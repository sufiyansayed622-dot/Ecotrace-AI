# 🌍 EcoTrace — Your AI Carbon Coach

> Understand, track, and reduce your carbon footprint through simple daily actions and personalized AI insights.

**🔗 Live demo:** https://ecotrace-ai.netlify.app/
**💻 Source:** https://github.com/sufiyansayed622-dot/Ecotrace-AI
**Built for:** PromptWars by Google for Developers × Hack2skill — _Build with AI 2026_

---

## The problem

Most carbon calculators are one-time, guilt-inducing forms. You fill in 40 fields, see a scary number, and never come back. They tell you *what* your footprint is, but never help you *change* it.

## The solution

**EcoTrace turns a one-off calculator into a daily habit loop**, powered by Gemini:

| | Feature | How AI helps |
|---|---|---|
| 🧠 **Understand** | Describe your lifestyle in plain English — no forms. | Gemini parses free text into a structured, category-wise annual estimate, and lists its assumptions transparently. |
| 📊 **Track** | A dashboard with your footprint vs. world & Paris targets, a category breakdown, and a trend line. | Live snapshots show your footprint falling as you act. |
| ✅ **Reduce** | 4 personalized "simple actions" each day, biased toward *your* biggest emission source. | Gemini generates concrete, achievable swaps with estimated CO₂ savings. |
| 💡 **Personalized insight** | A warm weekly narrative: progress, a number, and your next focus area. | Gemini reads your history and savings to coach you. |

Gamification — a CO₂-saved counter, daily streaks 🔥, and badges — keeps the loop sticky, which is where real reduction comes from.

## Why it stands out

- **Conversational input** instead of tedious forms — the AI does the accounting.
- **Personalized**, not generic: actions and insights target your specific top source.
- **Always works**: if no API key is present, a built-in keyword estimator and an action library keep the full experience functional (graceful degradation).
- **Zero build step**: plain HTML/JS — loads instantly, easy to audit, easy to host.

## Tech stack

- **Frontend:** Vanilla JS + Tailwind (CDN) + Chart.js — no bundler, no framework lock-in
- **AI:** Google **Gemini 2.5 Flash** via the Generative Language REST API, using structured JSON output (`responseSchema`)
- **Storage:** Browser `localStorage` (no backend, fully private)
- **Hosting:** Netlify (static, zero-build deploy)

## Run locally

```bash
# 1. Clone
git clone https://github.com/sufiyansayed622-dot/Ecotrace-AI.git && cd Ecotrace-AI

# 2. Add your Gemini key (free: https://aistudio.google.com/apikey)
cp public/config.example.js public/config.js
# edit public/config.js and paste your key

# 3. Serve the static folder
npx serve public        # or: python -m http.server -d public
```

> The app also runs **without** a key — it falls back to a transparent keyword-based estimate.

## Testing

Unit tests (Vitest + jsdom) cover the pure carbon logic, the emission dataset, and the Gemini API layer (key resolution + fetch handling, with `fetch` mocked).

```bash
npm install
npm test              # run the suite once
npm run test:watch    # watch mode
npm run test:coverage # coverage report (public/*.js)
```

Tests live in [`tests/`](tests/). The runtime stays build-free — the browser loads the same `public/*.js` files via `<script>` tags; the tests import them through small, additive CommonJS export guards.

## Accessibility

The UI targets WCAG 2.1 AA: a skip link, semantic landmarks, labelled form controls, `aria-label`/`aria-pressed` on icon-only buttons, `role="img"` text alternatives for the charts, `aria-live` regions for async AI content, AA-contrast text on the dark theme, a focus-visible keyboard ring, and `prefers-reduced-motion` support.

## Deploy

Any static host works — the app is just the `public/` folder.

- **Netlify (used here):** drag the `public/` folder onto https://app.netlify.com/drop, or `netlify deploy --dir=public --prod`.
- **Firebase Hosting:** `firebase init hosting` (public dir = `public`) then `firebase deploy`.

## Security note

The Gemini key lives in `public/config.js`, which is **gitignored** (never committed). For the public demo it is restricted by **HTTP-referrer** in Google Cloud Console so it only works from the hosting domain.

## Emission factors

Approximate values from public datasets (UK DEFRA 2023, EPA, Our World in Data). See [`public/data.js`](public/data.js). Designed to be directionally accurate for coaching, not for compliance reporting.

---

Made with 💚 for a lighter planet.
