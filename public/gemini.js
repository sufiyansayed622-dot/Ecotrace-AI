// EcoTrace — Gemini API layer.
// Key resolution order: window.GEMINI_API_KEY (from config.js, used on the live demo)
// -> localStorage (bring-your-own-key) -> null (triggers key modal / local fallback).
window.Gemini = (function () {
  const MODEL = 'gemini-2.5-flash';
  const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

  function getKey() {
    return (window.GEMINI_API_KEY && window.GEMINI_API_KEY !== 'PASTE_YOUR_KEY_HERE')
      ? window.GEMINI_API_KEY
      : localStorage.getItem('eco_gemini_key');
  }

  async function call(prompt, schema) {
    const key = getKey();
    if (!key) throw new Error('NO_KEY');

    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.6,
        responseMimeType: 'application/json',
        ...(schema ? { responseSchema: schema } : {}),
      },
    };

    const res = await fetch(`${BASE}/${MODEL}:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Gemini ${res.status}: ${t.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(text);
  }

  // 1) Understand: free-text lifestyle -> structured annual emissions (kg CO2e by category)
  async function parseLifestyle(text) {
    const schema = {
      type: 'object',
      properties: {
        transport: { type: 'number' },
        food: { type: 'number' },
        home: { type: 'number' },
        shopping: { type: 'number' },
        assumptions: { type: 'array', items: { type: 'string' } },
        topSource: { type: 'string' },
      },
      required: ['transport', 'food', 'home', 'shopping', 'assumptions', 'topSource'],
    };
    const prompt = `You are a carbon-accounting assistant. Read this person's lifestyle description and estimate their ANNUAL carbon footprint in kg CO2e, split into four categories: transport, food, home (energy), shopping.

Use these reference emission factors:
- Petrol car: 0.17 kg/km. Bus: 0.10 kg/km. Train: 0.035 kg/km.
- Short-haul flight (one way): 250 kg. Long-haul (one way): 1100 kg.
- Beef meal: 6.0 kg, chicken: 1.6 kg, vegetarian: 0.7 kg, vegan: 0.5 kg.
- Home electricity: 0.42 kg/kWh; typical home ~2500 kWh/yr/person.
- New clothing item: 15 kg; online parcel: 0.5 kg.

Make reasonable assumptions for anything unstated and LIST them. Annualize daily/weekly habits (e.g. 20 km/day commute ≈ 20*2*250 working days). Identify which single category is their biggest source as "topSource" (one of: transport, food, home, shopping).

Lifestyle: """${text}"""

Return JSON only.`;
    return call(prompt, schema);
  }

  // 2) Reduce: personalized daily simple actions targeting the user's biggest source
  async function generateActions(profile) {
    const schema = {
      type: 'object',
      properties: {
        actions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              saving: { type: 'number' },
              icon: { type: 'string' },
              cat: { type: 'string' },
            },
            required: ['text', 'saving', 'icon', 'cat'],
          },
        },
      },
      required: ['actions'],
    };
    const prompt = `A user's annual carbon footprint (kg CO2e) is: transport ${profile.transport}, food ${profile.food}, home ${profile.home}, shopping ${profile.shopping}. Their biggest source is ${profile.topSource}.

Generate exactly 4 SPECIFIC, achievable "simple actions" they can do TODAY to cut emissions. Bias at least 2 actions toward their biggest source (${profile.topSource}). Each action: a short imperative sentence, an estimated kg CO2e saved (realistic single-day value, 0.4–7), a relevant emoji icon, and a category (transport/food/energy/shopping). Keep them friendly and concrete. Return JSON only.`;
    return call(prompt, schema);
  }

  // 3) Personalized insight: weekly narrative based on history + savings
  async function generateInsight(profile, savedKg, streak, actionsDone) {
    const schema = {
      type: 'object',
      properties: {
        headline: { type: 'string' },
        body: { type: 'string' },
        focus: { type: 'string' },
      },
      required: ['headline', 'body', 'focus'],
    };
    const totalT = ((profile.transport + profile.food + profile.home + profile.shopping) / 1000).toFixed(1);
    const prompt = `You are a warm, motivating carbon coach. The user's annual footprint is ${totalT} tonnes CO2e (transport ${profile.transport}, food ${profile.food}, home ${profile.home}, shopping ${profile.shopping} kg). Biggest source: ${profile.topSource}. So far they've saved ${savedKg.toFixed(1)} kg CO2 through ${actionsDone} completed actions, on a ${streak}-day streak.

Write a short personalized weekly insight:
- "headline": one encouraging line (max 8 words).
- "body": 2–3 sentences. Mention a concrete number, acknowledge progress, and point to the biggest opportunity. Avoid jargon.
- "focus": the ONE category they should focus on next (transport/food/home/shopping).
Return JSON only.`;
    return call(prompt, schema);
  }

  return { getKey, parseLifestyle, generateActions, generateInsight };
})();

// Allow unit tests (Node/Vitest) to import the API layer. Harmless in the browser.
if (typeof module !== 'undefined' && module.exports) module.exports = window.Gemini;
