// Unit tests for the Gemini API layer: key resolution and fetch handling.
// jsdom provides window + localStorage; fetch is mocked per test.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Gemini from '../public/gemini.js';

beforeEach(() => {
  delete window.GEMINI_API_KEY;
  localStorage.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  delete window.GEMINI_API_KEY;
  localStorage.clear();
});

describe('Gemini.getKey', () => {
  it('prefers an embedded window.GEMINI_API_KEY', () => {
    window.GEMINI_API_KEY = 'embedded-key';
    localStorage.setItem('eco_gemini_key', 'ls-key');
    expect(Gemini.getKey()).toBe('embedded-key');
  });

  it('ignores the placeholder and falls back to localStorage', () => {
    window.GEMINI_API_KEY = 'PASTE_YOUR_KEY_HERE';
    localStorage.setItem('eco_gemini_key', 'ls-key');
    expect(Gemini.getKey()).toBe('ls-key');
  });

  it('returns null when no key is available anywhere', () => {
    expect(Gemini.getKey()).toBeNull();
  });
});

describe('Gemini.parseLifestyle', () => {
  it('throws NO_KEY when no key is configured', async () => {
    await expect(Gemini.parseLifestyle('I drive a lot')).rejects.toThrow('NO_KEY');
  });

  it('returns parsed JSON from a successful response', async () => {
    window.GEMINI_API_KEY = 'test-key';
    const payload = { transport: 1000, food: 800, home: 1050, shopping: 600, topSource: 'transport', assumptions: ['x'] };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
      }),
    });

    const result = await Gemini.parseLifestyle('I drive 20 km a day');
    expect(result).toEqual(payload);
    expect(global.fetch).toHaveBeenCalledOnce();
  });

  it('throws an error containing the HTTP status on a failed response', async () => {
    window.GEMINI_API_KEY = 'test-key';
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => 'rate limited',
    });

    await expect(Gemini.parseLifestyle('hello')).rejects.toThrow('429');
  });
});
