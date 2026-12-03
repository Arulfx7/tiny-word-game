// WORDFALL — render.js
// One clear job: everything the player sees, drawn on one canvas.
import { CONFIG } from './config.js';

const TILE_COLORS = [
  '#2b6cb0', '#2c7a7b', '#6b46c1', '#b7791f', '#c53030', '#276749',
];
function tileColor(ch) {
  if (ch === '★') return '#d69e2e';
  if (ch === '💣') return '#1a202c';
  const v = CONFIG.values[ch] || 1;
  if (v >= 8) return '#9b2c2c';
  if (v >= 4) return '#975a16';
  if (v >= 3) return '#2c5282';
  return '#2d3748';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.flash = 0; // clear flash timer 0..1
    this.flashWords = [];
  }

  draw(game) {
    const { ctx } = this;
    ctx.clearRect(0, 0, 1280, 800);
    // Backdrop.
    const g = ctx.createLinearGradient(0, 0, 0, 800);
    g.addColorStop(0, '#171923');
    g.addColorStop(1, '#1a202c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 800);
    this.drawHeader(game);
    if (game.state === 'menu') this.drawMenu(game);
    else if (game.state === 'over') { this.drawBoard(game); this.drawSide(game); this.drawGameOver(game); }
    else { this.drawBoard(game); this.drawSide(game); if (game.state === 'paused') this.drawPaused(); }
    if (this.flash > 0) this.drawFlash();
  }

  drawHeader(game) {
    const { ctx } = this;
    ctx.fillStyle = '#f7fafc';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WORDFALL', 40, 52);
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = '#a0aec0';
    ctx.fillText('Catch letters. Build words. Clear the board.', 280, 50);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ecc94b';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(`SCORE ${game.board.score}`, 1240, 50);
    ctx.textAlign = 'left';
  }

  drawBoard(game) {
    const { ctx } = this;
    const { cell, boardX, boardY, cols, rows } = CONFIG;
    const bw = cols * cell, bh = rows * cell;
    // Danger glow when the well is nearly full.
    const fill = game.board.fillRatio();
    if (fill > 0.6) {
      ctx.fillStyle = `rgba(229,62,62,${0.10 + (fill - 0.6) * 0.5})`;
      ctx.fillRect(boardX - 10, boardY - 10, bw + 20, bh + 20);
    }
    ctx.fillStyle = '#0b0e14';
    roundRect(ctx, boardX - 6, boardY - 6, bw + 12, bh + 12, 12);
    ctx.fill();
    ctx.strokeStyle = '#4a5568';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Grid lines.
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let c = 1; c < cols; c++) {
      ctx.beginPath(); ctx.moveTo(boardX + c * cell, boardY); ctx.lineTo(boardX + c * cell, boardY + bh); ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      ctx.beginPath(); ctx.moveTo(boardX, boardY + r * cell); ctx.lineTo(boardX + bw, boardY + r * cell); ctx.stroke();
    }
    // Locked tiles.
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = game.board.grid[r][c];
        if (t) this.drawTile(boardX + c * cell, boardY + r * cell, t.ch, false);
      }
    }
    // Highlight the words that just cleared.
    if (game.board.lastClears.length) {
      ctx.save();
      ctx.strokeStyle = '#ecc94b';
      ctx.lineWidth = 3;
      for (const f of game.board.lastClears) {
        for (const [r, c] of f.cells) {
          ctx.strokeRect(boardX + c * cell + 2, boardY + r * cell + 2, cell - 4, cell - 4);
        }
      }
      ctx.restore();
    }
    // Falling tile.
    const f = game.board.falling;
    if (f && game.state === 'playing') {
      const y = boardY + f.row * cell;
      // Ghost: where it will land.
      let gr = Math.floor(f.row);
      while (gr + 1 < rows && !game.board.grid[gr + 1][f.col]) gr++;
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(boardX + f.col * cell + 4, boardY + gr * cell + 4, cell - 8, cell - 8);
      ctx.restore();
      this.drawTile(boardX + f.col * cell, y, f.ch, true);
    }
    // Last clear banner (only while playing — the end screen has its own panel).
    if (game.state === 'playing' && game.board.lastClears.length) {
      const f = game.board.lastClears[0];
      ctx.fillStyle = '#ecc94b';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${f.word}  +${f.points}`, boardX + bw / 2, boardY + bh + 34);
      ctx.textAlign = 'left';
    }
  }

  drawTile(x, y, ch, falling) {
    const { ctx } = this;
    const { cell } = CONFIG;
    const pad = falling ? 3 : 4;
    ctx.fillStyle = tileColor(ch);
    roundRect(ctx, x + pad, y + pad, cell - pad * 2, cell - pad * 2, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (ch === '★') {
      ctx.font = '700 30px system-ui, sans-serif';
      ctx.fillText('★', x + cell / 2, y + cell / 2 + 1);
    } else if (ch === '💣') {
      this.drawBomb(x + cell / 2, y + cell / 2);
    } else {
      ctx.font = '800 30px system-ui, sans-serif';
      ctx.fillText(ch, x + cell / 2, y + cell / 2 + 1);
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillStyle = '#cbd5e0';
      ctx.fillText(String(CONFIG.values[ch] || 1), x + cell - 13, y + cell - 12);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  drawBomb(cx, cy) {
    const { ctx } = this;
    ctx.fillStyle = '#f7fafc';
    ctx.beginPath(); ctx.arc(cx, cy + 3, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f7fafc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 8, cy - 8); ctx.quadraticCurveTo(cx + 16, cy - 16, cx + 20, cy - 12); ctx.stroke();
    ctx.fillStyle = '#ecc94b';
    ctx.beginPath(); ctx.arc(cx + 21, cy - 12, 3, 0, Math.PI * 2); ctx.fill();
  }

  drawSide(game) {
    const { ctx } = this;
    const b = game.board;
    const x = 640, w = 600;
    ctx.fillStyle = '#1a202c';
    roundRect(ctx, x, 80, w, 648, 14);
    ctx.fill();
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 2;
    ctx.stroke();
    let y = 128;
    const row = (label, value, accent) => {
      ctx.fillStyle = '#a0aec0';
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText(label, x + 28, y);
      ctx.fillStyle = accent || '#f7fafc';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(value, x + w - 28, y + 2);
      ctx.textAlign = 'left';
      y += 52;
    };
    row('LEVEL', `Lv ${b.level}`, '#68d391');
    row('WORDS FOUND', String(b.wordsFound), '#f7fafc');
    row('BEST COMBO', `×${Math.max(1, b.bestCombo)}`, '#ecc94b');
    row('LONGEST WORD', b.longestWord || '—', '#63b3ed');
    // Next tile.
    ctx.fillStyle = '#a0aec0';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText('NEXT TILE', x + 28, y + 6);
    this.drawTile(x + w - 96, y - 26, b.next, false);
    y += 62;
    // Progress to next level.
    const into = b.wordsCleared % CONFIG.wordsPerLevel;
    ctx.fillStyle = '#a0aec0';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(`NEXT LEVEL  ${into}/${CONFIG.wordsPerLevel} words`, x + 28, y + 6);
    ctx.fillStyle = '#2d3748';
    roundRect(ctx, x + 28, y + 18, w - 56, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#68d391';
    roundRect(ctx, x + 28, y + 18, (w - 56) * (into / CONFIG.wordsPerLevel), 14, 7);
    ctx.fill();
    y += 64;
    // Combo meter.
    if (b.combo > 1) {
      ctx.fillStyle = '#ecc94b';
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.fillText(`🔥 COMBO ×${b.combo} — keep clearing!`, x + 28, y + 6);
      y += 40;
    }
    // Controls reminder.
    ctx.fillStyle = '#a0aec0';
    ctx.font = '600 16px system-ui, sans-serif';
    const lines = [
      '← → move tile    ↓ soft drop    SPACE hard drop',
      'P pause    M sound    R restart',
      '★ wild tile counts as ANY letter.',
      '💣 bomb tile clears its whole row.',
      'Words read left → right and top → bottom, 3+ letters.',
    ];
    for (const line of lines) { ctx.fillText(line, x + 28, y + 6); y += 26; }
  }

  drawMenu(game) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(11,14,20,0.88)';
    ctx.fillRect(0, 80, 1280, 648);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ecc94b';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText('WORDFALL', 640, 190);
    ctx.fillStyle = '#f7fafc';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('Catch falling letters. Build words. Clear the board.', 640, 232);
    const lines = [
      'HOW TO PLAY',
      'Letters fall one at a time — steer each one with ← →, then drop it with SPACE.',
      'Any word of 3+ letters clears — across or down: longer words pay more, rare letters pay more.',
      'Chain clears back-to-back to build a COMBO multiplier. ★ is wild — any letter.',
      '💣 clears its whole row. Every 5 words you level up and the letters fall faster.',
      'The board fills to the top and the game is over. How long can you keep it clear?',
      '',
      'CONTROLS — ← → move · ↓ soft drop · SPACE hard drop · P pause · M sound · R restart',
    ];
    ctx.font = '600 19px system-ui, sans-serif';
    let y = 292;
    for (const line of lines) {
      if (line === 'HOW TO PLAY') { ctx.fillStyle = '#68d391'; ctx.font = '800 22px system-ui, sans-serif'; }
      else if (line.startsWith('CONTROLS')) { ctx.fillStyle = '#ecc94b'; ctx.font = '700 18px system-ui, sans-serif'; }
      else { ctx.fillStyle = '#e2e8f0'; ctx.font = '600 19px system-ui, sans-serif'; }
      ctx.fillText(line, 640, y);
      y += 34;
    }
    // Start button.
    ctx.fillStyle = '#ecc94b';
    roundRect(ctx, 520, 560, 240, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#1a202c';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('▶  START  (Enter)', 640, 602);
    ctx.textAlign = 'left';
    game.menuButton = { x: 520, y: 560, w: 240, h: 64 };
  }

  drawPaused() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(11,14,20,0.75)';
    ctx.fillRect(0, 80, 1280, 648);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f7fafc';
    ctx.font = '800 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', 640, 380);
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText('Press P to keep playing', 640, 424);
    ctx.textAlign = 'left';
  }

  drawGameOver(game) {
    const { ctx } = this;
    const b = game.board;
    ctx.fillStyle = 'rgba(11,14,20,0.88)';
    ctx.fillRect(0, 80, 1280, 648);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fc8181';
    ctx.font = '800 56px system-ui, sans-serif';
    ctx.fillText('BOARD FULL!', 640, 210);
    ctx.fillStyle = '#f7fafc';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE  ${b.score}`, 640, 290);
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    const lines = [
      `Words found: ${b.wordsFound}    Best combo: ×${Math.max(1, b.bestCombo)}    Longest word: ${b.longestWord || '—'}`,
      `Level reached: ${b.level}`,
      '',
      'Press R or Enter to play again — one more run?',
    ];
    let y = 350;
    for (const line of lines) { ctx.fillText(line, 640, y); y += 36; }
    ctx.fillStyle = '#ecc94b';
    roundRect(ctx, 500, 500, 280, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#1a202c';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('↻  PLAY AGAIN  (R)', 640, 542);
    ctx.textAlign = 'left';
    game.overButton = { x: 500, y: 500, w: 280, h: 64 };
  }

  drawFlash() {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = this.flash * 0.25;
    ctx.fillStyle = '#ecc94b';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.restore();
  }
}
