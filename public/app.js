// EcoTrace — app controller
window.App = (function () {
  const LS = 'eco_state_v1';
  let state = load();
  let charts = {};

  const PRESETS = [
    'Daily 25 km car commute, eat meat most days, 2 flights a year',
    'I cycle to work, vegetarian, rarely fly, small apartment',
    'Work from home, order takeout often, lots of online shopping',
  ];

  function load() {
    try { return JSON.parse(localStorage.getItem(LS)) || null; } catch { return null; }
  }
  function save() { localStorage.setItem(LS, JSON.stringify(state)); }
  function today() { return new Date().toISOString().slice(0, 10); }

  // ---------- init ----------
  function init() {
    // preset chips
    document.getElementById('presetChips').innerHTML = PRESETS.map((p, i) =>
      `<button onclick="App.usePreset(${i})" class="text-xs text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1.5">${p.slice(0, 38)}…</button>`
    ).join('');

    // nav
    document.querySelectorAll('.navbtn').forEach(b =>
      b.addEventListener('click', () => show(b.dataset.view)));

    if (state && state.profile) {
      document.getElementById('statBar').classList.remove('hidden');
      document.getElementById('bottomNav').classList.remove('hidden');
      ensureDailyActions();
      show('dashboard');
    } else {
      show('estimate');
    }
  }

  function usePreset(i) { document.getElementById('lifestyleInput').value = PRESETS[i]; }

  // ---------- view switching ----------
  function show(view) {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    document.getElementById('view-' + view).classList.remove('hidden');
    document.querySelectorAll('.navbtn').forEach(b => {
      const current = b.dataset.view === view;
      b.classList.toggle('active', current);
      if (current) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    if (view === 'dashboard') renderDashboard();
    if (view === 'actions') renderActions();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- 1. ESTIMATE (Understand) ----------
  async function estimate() {
    const text = document.getElementById('lifestyleInput').value.trim();
    const err = document.getElementById('estimateError');
    err.classList.add('hidden');
    if (text.length < 12) { err.textContent = 'Tell me a bit more about your week first 🙂'; err.classList.remove('hidden'); return; }

    setLoading(true);
    let profile;
    try {
      profile = await Gemini.parseLifestyle(text);
    } catch (e) {
      if (e.message === 'NO_KEY') {
        // offline fallback so the app always works
        profile = localEstimate(text);
        profile._fallback = true;
      } else {
        setLoading(false);
        err.textContent = 'AI error: ' + e.message + ' — using quick estimate instead.';
        err.classList.remove('hidden');
        profile = localEstimate(text);
        profile._fallback = true;
      }
    }

    state = state || {};
    state.profile = profile;
    state.rawText = text;
    state.saved = state.saved || 0;
    state.streak = state.streak || 0;
    state.actionsDone = state.actionsDone || 0;
    state.history = state.history || [];
    pushSnapshot();
    state.actions = null; state.insight = null; // regenerate
    save();
    setLoading(false);

    document.getElementById('statBar').classList.remove('hidden');
    document.getElementById('bottomNav').classList.remove('hidden');
    await ensureDailyActions();
    show('dashboard');
    refreshInsight();
  }

  function setLoading(b) {
    document.getElementById('estimateSpinner').classList.toggle('hidden', !b);
    document.getElementById('estimateBtnText').textContent = b ? 'Analyzing your lifestyle…' : 'Estimate my footprint →';
    const btn = document.getElementById('estimateBtn');
    btn.disabled = b;
    btn.setAttribute('aria-busy', b ? 'true' : 'false');
  }

  // keyword heuristic — no API needed
  function localEstimate(text) {
    const t = text.toLowerCase();
    const F = ECO.factors;
    const num = (re, d) => { const m = t.match(re); return m ? parseFloat(m[1]) : d; };

    let transport = 0;
    const km = num(/(\d+)\s?km/, t.includes('commut') || t.includes('drive') ? 15 : 0);
    if (t.includes('car') || t.includes('drive') || t.includes('commut')) transport += km * F.car_petrol_km * 2 * 250;
    if (t.includes('cycle') || t.includes('bike') || t.includes('walk')) transport += 50;
    if (t.includes('bus') || t.includes('train') || t.includes('public')) transport += km * F.train_km * 2 * 250;
    const flights = num(/(\d+)\s?(flight|fly)/, t.includes('fly') || t.includes('flight') ? 2 : 0);
    transport += flights * F.flight_short_trip * 2;
    if (transport === 0) transport = 1500;

    let food;
    if (t.includes('vegan')) food = F.meal_vegan * 3 * 365;
    else if (t.includes('vegetarian') || t.includes('veg ')) food = F.meal_vegetarian * 3 * 365;
    else if (t.includes('meat most') || t.includes('lots of meat') || t.includes('daily meat')) food = F.meal_beef * 1.2 * 365;
    else if (t.includes('meat')) food = F.meal_chicken * 2 * 365;
    else food = 1.8 * 3 * 365;

    let home = 2500 * F.electricity_kwh;
    if (t.includes('small') || t.includes('apartment') || t.includes('flat')) home *= 0.7;
    if (t.includes('large') || t.includes('house')) home *= 1.4;

    let shopping = 600;
    if (t.includes('online shop') || t.includes('lots of online') || t.includes('shop a lot')) shopping = 1400;
    if (t.includes('rarely buy') || t.includes('minimal')) shopping = 300;

    const cats = { transport, food, home, shopping };
    const topSource = Object.entries(cats).sort((a, b) => b[1] - a[1])[0][0];
    return {
      transport: Math.round(transport), food: Math.round(food),
      home: Math.round(home), shopping: Math.round(shopping),
      topSource,
      assumptions: ['Quick estimate from keywords (add a Gemini key for precise AI analysis).'],
    };
  }

  function totalKg(p) { return p.transport + p.food + p.home + p.shopping; }
  function pushSnapshot() {
    const t = (totalKg(state.profile) - (state.saved || 0)) / 1000;
    state.history = state.history || [];
    const d = today();
    const last = state.history[state.history.length - 1];
    if (last && last.date === d) last.total = +t.toFixed(2);
    else state.history.push({ date: d, total: +t.toFixed(2) });
    if (state.history.length > 14) state.history = state.history.slice(-14);
  }

  // ---------- 2. DASHBOARD ----------
  function renderDashboard() {
    const p = state.profile; if (!p) return;
    const total = totalKg(p) / 1000;
    animateNumber(document.getElementById('totalTonnes'), total, 1);

    const A = ECO.averages;
    const vsWorld = ((total / A.world - 1) * 100);
    const cmp = vsWorld >= 0
      ? `That's ${Math.abs(vsWorld).toFixed(0)}% above the world average (${A.world}t).`
      : `That's ${Math.abs(vsWorld).toFixed(0)}% below the world average (${A.world}t) 🎉`;
    document.getElementById('comparisonText').textContent = cmp;

    // bar: scale 0..(2x world)
    const pct = Math.min(100, (total / (A.world * 2)) * 100);
    document.getElementById('footprintBar').style.width = pct + '%';

    // rating
    let rating = total <= A.target_2030 ? ['A', 'text-eco-400', 'Paris-aligned']
      : total <= A.world ? ['B', 'text-emerald-300', 'Below average']
      : total <= A.world * 1.5 ? ['C', 'text-amber-400', 'Above average']
      : ['D', 'text-rose-400', 'High impact'];
    document.getElementById('ratingBadge').innerHTML =
      `<div class="text-4xl font-black ${rating[1]}">${rating[0]}</div><p class="text-[10px] text-slate-400">${rating[2]}</p>`;

    drawDonut(p);
    drawTrend();

    document.getElementById('hdrSaved').textContent = Math.round(state.saved || 0);
    document.getElementById('hdrStreak').textContent = state.streak || 0;
  }

  function drawDonut(p) {
    const ctx = document.getElementById('donutChart');
    charts.donut?.destroy();
    charts.donut = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Transport', 'Food', 'Home', 'Shopping'],
        datasets: [{
          data: [p.transport, p.food, p.home, p.shopping],
          backgroundColor: ['#10b981', '#f59e0b', '#3b82f6', '#a855f7'],
          borderColor: '#0b1220', borderWidth: 3,
        }],
      },
      options: {
        cutout: '62%', plugins: {
          legend: { position: 'bottom', labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } },
        },
      },
    });
  }

  function drawTrend() {
    const ctx = document.getElementById('trendChart');
    charts.trend?.destroy();
    const h = state.history || [];
    const labels = h.map(x => x.date.slice(5));
    charts.trend = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 't CO₂e/yr (with your savings)',
          data: h.map(x => x.total),
          borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,.15)',
          fill: true, tension: .35, pointRadius: 4, pointBackgroundColor: '#34d399',
        }],
      },
      options: {
        plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,.04)' } },
          y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,.04)' } },
        },
      },
    });
  }

  // ---------- 3. ACTIONS (Reduce) ----------
  async function ensureDailyActions() {
    if (state.actions && state.actionsDate === today()) return;
    let actions;
    try {
      const r = await Gemini.generateActions(state.profile);
      actions = r.actions.slice(0, 4);
    } catch {
      // fallback: pick from library, bias to top source
      const lib = ECO.actionLibrary;
      const top = lib.filter(a => a.cat === state.profile.topSource);
      const rest = lib.filter(a => a.cat !== state.profile.topSource);
      actions = [...top, ...rest].slice(0, 4).map(a => ({ text: a.text, saving: a.saving, icon: a.icon, cat: a.cat }));
    }
    state.actions = actions.map((a, i) => ({ ...a, id: 'd' + i, done: false }));
    state.actionsDate = today();
    save();
  }

  function renderActions() {
    const p = state.profile; if (!p) return;
    document.getElementById('topSource').textContent = p.topSource;
    document.getElementById('savedTotal').textContent = Math.round(state.saved || 0);
    document.getElementById('streakNum').textContent = state.streak || 0;

    document.getElementById('actionsList').innerHTML = (state.actions || []).map(a => `
      <div class="action-card ${a.done ? 'done' : ''} bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-3">
        <div class="text-3xl" aria-hidden="true">${a.icon}</div>
        <div class="flex-1">
          <p class="action-text text-sm font-medium leading-snug">${a.text}</p>
          <p class="text-xs text-eco-300 mt-1">saves ~${a.saving} kg CO₂</p>
        </div>
        <button onclick="App.toggleAction('${a.id}')" role="switch" aria-pressed="${a.done ? 'true' : 'false'}" aria-label="Mark complete: ${a.text.replace(/"/g, '&quot;')}" class="shrink-0 h-9 w-9 rounded-full border-2 ${a.done ? 'bg-eco-500 border-eco-500 text-ink-900' : 'border-white/20 text-transparent hover:border-eco-400'} font-bold transition"><span aria-hidden="true">✓</span></button>
      </div>`).join('');

    renderBadges();
  }

  function toggleAction(id) {
    const a = state.actions.find(x => x.id === id); if (!a) return;
    a.done = !a.done;
    state.saved = (state.saved || 0) + (a.done ? a.saving : -a.saving);
    if (state.saved < 0) state.saved = 0;
    if (a.done) {
      state.actionsDone = (state.actionsDone || 0) + 1;
      bumpStreak();
    } else {
      state.actionsDone = Math.max(0, (state.actionsDone || 0) - 1);
    }
    pushSnapshot();
    save();
    renderActions();
    document.getElementById('hdrSaved').textContent = Math.round(state.saved);
    document.getElementById('hdrStreak').textContent = state.streak || 0;
    const el = document.getElementById('savedTotal'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }

  function bumpStreak() {
    const d = today();
    if (state.lastActionDate === d) return;
    const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    state.streak = state.lastActionDate === yest ? (state.streak || 0) + 1 : 1;
    state.lastActionDate = d;
  }

  function renderBadges() {
    document.getElementById('badgeRow').innerHTML = ECO.badges.map(b => {
      const got = (state.saved || 0) >= b.at;
      return `<div class="badge ${got ? 'unlocked' : 'locked'} text-center">
        <div class="text-3xl">${b.icon}</div>
        <p class="text-[10px] ${got ? 'text-eco-300' : 'text-slate-500'} mt-1">${b.name}</p>
        <p class="text-[9px] text-slate-500">${b.at}kg</p>
      </div>`;
    }).join('');
  }

  // ---------- 4. INSIGHTS (Personalized) ----------
  async function refreshInsight() {
    const box = document.getElementById('insightBox');
    box.innerHTML = `<div class="animate-pulse text-slate-400">Generating your personalized insight…</div>`;
    let ins;
    try {
      ins = await Gemini.generateInsight(state.profile, state.saved || 0, state.streak || 0, state.actionsDone || 0);
    } catch {
      const top = state.profile.topSource;
      ins = {
        headline: (state.saved > 0 ? 'Great momentum this week!' : 'Your journey starts now'),
        body: `You've saved ${(state.saved || 0).toFixed(1)} kg CO₂ so far. Your biggest opportunity is ${top} — small consistent swaps there will move the needle most.`,
        focus: top,
      };
    }
    state.insight = ins; save();
    box.innerHTML = `
      <p class="font-semibold text-eco-300">${ins.headline}</p>
      <p class="text-slate-300">${ins.body}</p>
      <p class="text-xs text-slate-400 pt-1">🎯 Next focus: <span class="text-eco-400 font-medium capitalize">${ins.focus}</span></p>`;
  }

  // ---------- utils ----------
  function animateNumber(el, target, dp) {
    const start = parseFloat(el.textContent) || 0;
    const t0 = performance.now(), dur = 700;
    function step(t) {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = (start + (target - start) * (1 - Math.pow(1 - k, 3))).toFixed(dp);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function reset() {
    if (!confirm('Reset all your EcoTrace data?')) return;
    localStorage.removeItem(LS); state = null;
    location.reload();
  }

  function saveKey() {
    const k = document.getElementById('keyInput').value.trim();
    if (k) { localStorage.setItem('eco_gemini_key', k); document.getElementById('keyModal').classList.add('hidden'); }
  }

  // key modal: show once if no key at all and user tries nothing — we keep it optional (fallback works)
  document.addEventListener('DOMContentLoaded', init);

  return {
    estimate, usePreset, toggleAction, refreshInsight, reset, saveKey, show,
    // exposed for unit testing (pure helpers, no DOM):
    localEstimate, totalKg,
  };
})();

// Allow unit tests (Node/Vitest) to import the controller's pure helpers.
if (typeof module !== 'undefined' && module.exports) module.exports = window.App;
