// Unit tests for EcoTrace's pure carbon logic and emission dataset.
// Vitest runs these in a jsdom environment, so `window` exists and the
// browser source files (data.js / app.js) load unchanged.
import { describe, it, expect } from 'vitest';

// data.js must load first: it sets window.ECO, which app.js reads at call time.
import ECO from '../public/data.js';
import App from '../public/app.js';

describe('ECO dataset sanity', () => {
  it('orders meal emission factors by carbon intensity', () => {
    const f = ECO.factors;
    expect(f.meal_beef).toBeGreaterThan(f.meal_chicken);
    expect(f.meal_chicken).toBeGreaterThan(f.meal_vegetarian);
    expect(f.meal_vegetarian).toBeGreaterThan(f.meal_vegan);
  });

  it('makes long-haul flights cost more than short-haul', () => {
    expect(ECO.factors.flight_long_trip).toBeGreaterThan(ECO.factors.flight_short_trip);
  });

  it('keeps reference averages plausible (target < world < usa)', () => {
    const a = ECO.averages;
    expect(a.target_2030).toBeLessThan(a.world);
    expect(a.world).toBeLessThan(a.usa);
  });

  it('has strictly ascending badge milestones', () => {
    const ats = ECO.badges.map(b => b.at);
    for (let i = 1; i < ats.length; i++) expect(ats[i]).toBeGreaterThan(ats[i - 1]);
  });

  it('has well-formed action library entries', () => {
    expect(ECO.actionLibrary.length).toBeGreaterThan(0);
    for (const a of ECO.actionLibrary) {
      expect(typeof a.text).toBe('string');
      expect(a.text.length).toBeGreaterThan(0);
      expect(typeof a.saving).toBe('number');
      expect(a.saving).toBeGreaterThan(0);
      expect(typeof a.icon).toBe('string');
      expect(['transport', 'food', 'energy', 'shopping']).toContain(a.cat);
    }
  });
});

describe('App.totalKg', () => {
  it('sums the four categories', () => {
    expect(App.totalKg({ transport: 100, food: 200, home: 300, shopping: 400 })).toBe(1000);
  });
});

describe('App.localEstimate', () => {
  it('returns rounded integers, a topSource, and assumptions', () => {
    const p = App.localEstimate('I drive 20 km a day to work and eat meat');
    for (const k of ['transport', 'food', 'home', 'shopping']) {
      expect(Number.isInteger(p[k])).toBe(true);
      expect(p[k]).toBeGreaterThan(0);
    }
    expect(['transport', 'food', 'home', 'shopping']).toContain(p.topSource);
    expect(Array.isArray(p.assumptions)).toBe(true);
    expect(p.assumptions.length).toBeGreaterThan(0);
  });

  it('makes a daily car commute the top source', () => {
    const p = App.localEstimate('I drive about 20 km a day to work, eat meat sometimes');
    // 20 km * 0.17 * 2 trips * 250 working days = 1700 kg
    expect(p.transport).toBe(1700);
    expect(p.topSource).toBe('transport');
  });

  it('applies the vegan food branch', () => {
    const p = App.localEstimate('I cycle to work every day, vegan diet, small apartment');
    // 0.5 kg/meal * 3 meals * 365 days = 547.5 -> 548
    expect(p.food).toBe(548);
  });

  it('applies the vegetarian food branch', () => {
    const p = App.localEstimate('vegetarian, work from home');
    // 0.7 * 3 * 365 ≈ 766.4999 (float) -> Math.round -> 766
    expect(p.food).toBe(766);
  });

  it('discounts home energy for a small apartment and inflates it for a house', () => {
    const small = App.localEstimate('vegan, small apartment');
    const big = App.localEstimate('vegan, large house');
    // base home = 2500 * 0.42 = 1050; small *0.7 = 735, house *1.4 = 1470
    expect(small.home).toBe(735);
    expect(big.home).toBe(1470);
  });

  it('parses an explicit flight count into transport', () => {
    const p = App.localEstimate('I fly 3 flights a year, otherwise stay home');
    // 3 flights * 250 kg * 2 (round trip) = 1500 kg
    expect(p.transport).toBeGreaterThanOrEqual(1500);
  });

  it('falls back to a default transport baseline when no signals are present', () => {
    const p = App.localEstimate('hello there, nothing relevant here at all');
    expect(p.transport).toBe(1500);
  });
});
