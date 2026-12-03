// WORDFALL — board.js
// One clear job: the grid, the falling tile, word finding, clearing and scoring.
import { CONFIG } from './config.js';
import { matchWord } from './words.js';

// A cell: { ch: 'A'-'Z' | '★' | '💣' } or null when empty.
export function emptyGrid() {
  return Array.from({ length: CONFIG.rows }, () => Array(CONFIG.cols).fill(null));
}

function drawLetter(rng) {
  const r = rng();
  if (r < CONFIG.wildChance) return '★';
  if (r < CONFIG.wildChance + CONFIG.bombChance) return '💣';
  const bag = CONFIG.bag;
  let total = 0;
  for (const k in bag) total += bag[k];
  let pick = rng() * total;
  for (const k in bag) {
    pick -= bag[k];
    if (pick <= 0) return k;
  }
  return 'E';
}

export class Board {
  constructor(rngFn) {
    this.rng = rngFn || Math.random;
    this.grid = emptyGrid();
    this.score = 0;
    this.level = 1;
    this.wordsCleared = 0;
    this.wordsFound = 0;
    this.bestCombo = 0;
    this.longestWord = '';
    this.combo = 0; // consecutive clears chained from one lock
    this.falling = null; // { col, row (float), ch }
    this.next = drawLetter(this.rng);
    this.lastClears = []; // [{ word, cells: [[r,c]...], points }] for feedback
    this.lastBomb = null; // { row } when a bomb just fired
    this.spawn();
  }

  speed() {
    return Math.min(
      CONFIG.baseSpeed + CONFIG.speedPerLevel * (this.level - 1),
      CONFIG.maxSpeed,
    );
  }

  spawn() {
    const ch = this.next;
    this.next = drawLetter(this.rng);
    const col = Math.floor(CONFIG.cols / 2) - 1;
    this.falling = { col, row: -1, ch };
    // Spawn blocked: the well is full.
    if (this.grid[0][col] && this.grid[0][col].ch !== null) return false;
    return true;
  }

  move(dir) {
    if (!this.falling) return;
    const next = this.falling.col + dir;
    if (next < 0 || next >= CONFIG.cols) return;
    const r = Math.floor(this.falling.row);
    if (r >= 0 && this.grid[r][next]) return;
    this.falling.col = next;
  }

  // Advance the falling tile by dt seconds. Returns 'landed' | 'over' | null.
  step(dt, softDrop) {
    if (!this.falling) return null;
    const speed = this.speed() * (softDrop ? CONFIG.softDropMult : 1);
    this.falling.row += speed * dt;
    const r = Math.floor(this.falling.row);
    const landed =
      r >= CONFIG.rows - 1 ||
      (r + 1 < CONFIG.rows && this.grid[r + 1][this.falling.col]);
    if (!landed) return null;
    return this.lock();
  }

  hardDrop() {
    if (!this.falling) return null;
    let r = Math.floor(this.falling.row);
    while (r + 1 < CONFIG.rows && !this.grid[r + 1][this.falling.col]) r++;
    this.falling.row = r;
    return this.lock();
  }

  lock() {
    const f = this.falling;
    const r = Math.floor(f.row);
    this.falling = null;
    if (r < 0) return 'over'; // locked above the board
    this.grid[r][f.col] = { ch: f.ch };
    if (f.ch === '💣') {
      // Bomb: clears its whole row, no word needed.
      const cells = [];
      for (let c = 0; c < CONFIG.cols; c++) {
        if (this.grid[r][c]) cells.push([r, c]);
      }
      for (const [rr, cc] of cells) this.grid[rr][cc] = null;
      this.lastBomb = { row: r };
      this.lastClears = [];
      const pts = CONFIG.bombScore * this.level;
      this.score += pts;
      this.combo = 0;
      this.collapse();
      return this.spawn() ? 'bomb' : 'over';
    }
    this.lastBomb = null;
    const cleared = this.scanAndClear();
    if (cleared.length === 0) this.combo = 0;
    this.collapse();
    return this.spawn() ? (cleared.length ? 'clear' : 'landed') : 'over';
  }

  // Find every dictionary word in every row AND every column, clear its
  // cells, score it. Words read left-to-right and top-to-bottom.
  scanAndClear() {
    const found = [];
    const toClear = new Set();
    const scanLine = (cells) => {
      // cells: [{r, c, ch}] in line order; find words in each contiguous run.
      let i = 0;
      while (i < cells.length) {
        if (!cells[i].ch) { i++; continue; }
        let end = i;
        while (end < cells.length && cells[end].ch) end++;
        const runLen = end - i;
        const used = new Set();
        for (let len = Math.min(runLen, 7); len >= 3; len--) {
          for (let s = i; s + len <= end; s++) {
            let claimed = false;
            for (let k = s; k < s + len; k++) if (used.has(k)) { claimed = true; break; }
            if (claimed) continue;
            const str = cells.slice(s, s + len).map((cell) => cell.ch).join('');
            const word = matchWord(str);
            if (!word) continue;
            let pts = 0;
            for (const ch of word) pts += CONFIG.values[ch] || 1;
            pts = Math.round(pts * (CONFIG.lengthMult[len] || 1));
            const wordCells = [];
            for (let k = s; k < s + len; k++) { used.add(k); wordCells.push([cells[k].r, cells[k].c]); }
            found.push({ word, cells: wordCells, points: pts });
          }
        }
        i = end;
      }
    };
    for (let r = 0; r < CONFIG.rows; r++) {
      scanLine(this.grid[r].map((cell, c) => ({ r, c, ch: cell ? cell.ch : null })));
    }
    for (let c = 0; c < CONFIG.cols; c++) {
      const col = [];
      for (let r = 0; r < CONFIG.rows; r++) col.push({ r, c, ch: this.grid[r][c] ? this.grid[r][c].ch : null });
      scanLine(col);
    }
    if (found.length === 0) { this.lastClears = []; return found; }
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    let total = 0;
    for (const f of found) {
      const pts = f.points * this.combo;
      total += pts;
      f.points = pts;
      for (const [r, c] of f.cells) toClear.add(`${r},${c}`);
      if (f.word.length > this.longestWord.length) this.longestWord = f.word;
    }
    for (const key of toClear) {
      const [r, c] = key.split(',').map(Number);
      this.grid[r][c] = null;
    }
    this.score += total;
    this.wordsCleared += found.length;
    this.wordsFound += found.length;
    this.level = Math.floor(this.wordsCleared / CONFIG.wordsPerLevel) + 1;
    this.lastClears = found;
    return found;
  }

  // Let tiles above empty cells fall, then re-scan (cascades can chain).
  collapse() {
    for (let c = 0; c < CONFIG.cols; c++) {
      let write = CONFIG.rows - 1;
      for (let r = CONFIG.rows - 1; r >= 0; r--) {
        if (this.grid[r][c]) {
          if (write !== r) {
            this.grid[write][c] = this.grid[r][c];
            this.grid[r][c] = null;
          }
          write--;
        }
      }
    }
    // Cascades: a fall can complete a new word. Chain them, combo grows.
    let guard = 0;
    while (guard++ < 8) {
      const more = this.scanAndClear();
      if (more.length === 0) break;
      this.collapse();
    }
  }

  // How full the board is (0..1) — drives the danger glow.
  fillRatio() {
    let n = 0;
    for (const row of this.grid) for (const cell of row) if (cell) n++;
    return n / (CONFIG.rows * CONFIG.cols);
  }

  // For the play screenshot: a staged, readable mid-game board.
  static staged(rngFn) {
    const b = new Board(rngFn);
    b.grid = emptyGrid();
    const put = (r, word) => {
      const start = Math.floor((CONFIG.cols - word.length) / 2);
      [...word].forEach((ch, i) => { b.grid[r][start + i] = { ch }; });
    };
    put(11, 'CAT');
    put(10, 'FISH');
    put(9, 'DOG');
    put(8, 'SUN');
    put(7, 'STAR');
    b.grid[6][1] = { ch: '★' };
    b.grid[6][2] = { ch: 'A' };
    b.grid[6][3] = { ch: 'T' };
    b.score = 1250;
    b.level = 3;
    b.wordsFound = 14;
    b.wordsCleared = 14;
    b.bestCombo = 2;
    b.combo = 2;
    b.longestWord = 'PLANET';
    b.falling = { col: 4, row: 3.2, ch: 'E' };
    b.next = 'R';
    b.lastClears = [{ word: 'STAR', cells: [[7, 2], [7, 3], [7, 4], [7, 5]], points: 36 }];
    return b;
  }
}
