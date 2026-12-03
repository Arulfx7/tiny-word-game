// WORDFALL — main.js
// One clear job: the game loop and the state machine (menu → playing →
// paused → over), plus the score/level feedback the player sees.
import { CONFIG } from './config.js';
import { Board } from './board.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { AudioFX } from './audio.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.audio = new AudioFX();
    this.board = new Board();
    this.state = 'menu'; // menu | playing | paused | over
    this.softDrop = false;
    this.startedAt = 0;
    this.elapsed = 0;
    this.menuButton = null;
    this.overButton = null;
    this.last = performance.now();
    this.input = new Input(this, canvas);
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    if (shot) applyShot(this, shot, Number(params.get('seed') || 1));
    requestAnimationFrame((t) => this.loop(t));
  }

  loop(t) {
    const dt = Math.min((t - this.last) / 1000, 0.1);
    this.last = t;
    if (this.state === 'playing') {
      this.elapsed = (t - this.startedAt) / 1000;
      const before = this.board.score;
      const beforeLevel = this.board.level;
      const res = this.board.step(dt, this.softDrop);
      if (res === 'clear') {
        this.audio.clear(this.board.lastClears.length);
        this.renderer.flash = 1;
        this.renderer.flashWords = this.board.lastClears.map((f) => f.word);
      } else if (res === 'bomb') {
        this.audio.bomb();
        this.renderer.flash = 1;
      } else if (res === 'landed') {
        this.audio.land();
      } else if (res === 'over') {
        this.gameOver();
      }
      if (this.board.level > beforeLevel) this.audio.level();
      void before;
    }
    if (this.renderer.flash > 0) this.renderer.flash = Math.max(0, this.renderer.flash - dt * 2.5);
    this.renderer.draw(this);
    requestAnimationFrame((tt) => this.loop(tt));
  }

  start() {
    this.board = new Board();
    this.state = 'playing';
    this.startedAt = performance.now();
    this.audio.start();
  }

  restart() {
    if (this.state === 'menu') return;
    this.start();
  }

  confirm() {
    if (this.state === 'menu') this.start();
    else if (this.state === 'over') this.start();
  }

  togglePause() {
    if (this.state === 'playing') { this.state = 'paused'; this.softDrop = false; }
    else if (this.state === 'paused') { this.state = 'playing'; this.last = performance.now(); }
  }

  gameOver() {
    this.state = 'over';
    this.audio.over();
  }

  moveTile(dir) {
    if (this.state !== 'playing') return;
    this.board.move(dir);
    this.audio.move();
  }

  hardDrop() {
    if (this.state !== 'playing') return;
    const res = this.board.hardDrop();
    if (res === 'clear') { this.audio.clear(this.board.lastClears.length); this.renderer.flash = 1; }
    else if (res === 'bomb') { this.audio.bomb(); this.renderer.flash = 1; }
    else if (res === 'landed') this.audio.land();
    else if (res === 'over') this.gameOver();
  }

  click(x, y) {
    if (this.state === 'menu' && this.menuButton) {
      const b = this.menuButton;
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { this.start(); return; }
    }
    if (this.state === 'over' && this.overButton) {
      const b = this.overButton;
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { this.start(); return; }
    }
    if (this.state !== 'playing') return;
    // Click a board column: slide the falling tile toward it.
    const { cell, boardX, boardY, cols, rows } = CONFIG;
    if (x >= boardX && x < boardX + cols * cell && y >= boardY && y < boardY + rows * cell) {
      const col = Math.floor((x - boardX) / cell);
      const f = this.board.falling;
      if (f) {
        const dir = col > f.col ? 1 : col < f.col ? -1 : 0;
        if (dir) this.moveTile(dir);
      }
    }
  }
}

const canvas = document.getElementById('game');
canvas.width = 1280;
canvas.height = 800;
window.__wordfall = new Game(canvas);
