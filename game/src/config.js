// WORDFALL — config.js
// One clear job: every tunable number of the game lives here.
export const CONFIG = {
  cols: 8,
  rows: 12,
  // Fall speed in rows per second at each level (level 1 is gentle).
  baseSpeed: 1.15,
  speedPerLevel: 0.22,
  maxSpeed: 4.2,
  softDropMult: 4,
  // Words cleared to climb one level.
  wordsPerLevel: 5,
  // Letter values (Scrabble-like): common letters cheap, rare letters rich.
  values: {
    A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5,
    L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4,
    W: 4, X: 8, Y: 4, Z: 10,
  },
  // How often each letter is drawn (Scrabble bag counts).
  bag: {
    A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1,
    L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2,
    W: 2, X: 1, Y: 2, Z: 1,
  },
  wildChance: 0.03, // ★ tile: counts as any letter in a word
  bombChance: 0.02, // 💣 tile: clears the whole row it lands in
  // Score multiplier by word length.
  lengthMult: { 3: 1, 4: 1.5, 5: 2, 6: 3, 7: 4 },
  bombScore: 25,
  // Board geometry (logical canvas 1280x800).
  cell: 54,
  boardX: 150,
  boardY: 80,
};

// Seeded RNG (mulberry32) — deterministic staged scenes for screenshots.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
