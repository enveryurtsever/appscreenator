/**
 * Deterministic, seedable randomness for the creative pipeline.
 * Same inputs + same seed => identical creative brief (reproducible & testable).
 */

export function hashString(input = '') {
  let h = 2166136261 >>> 0;
  for (const ch of String(input)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function createRng(seed = 1) {
  let a = seed >>> 0 || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    seed: seed >>> 0,
    next,
    int: (n) => Math.floor(next() * n),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    }
  };
}

/** Stable 31-bit FLUX seed for a slide background variant. */
export function slideImageSeed(campaignSeed, slideIndex, variant = 0) {
  return hashString(`${campaignSeed}:${slideIndex}:${variant}`) % 2147483647;
}
