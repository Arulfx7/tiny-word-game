// WORDFALL — shots.js
// One clear job: deterministic staged scenes for the screenshots the maker
// takes (?shot=start|play|end&seed=N). The scenes are built by the game's
// own code, so every screenshot is a real render of the game.
import { Board } from './board.js';
import { rng } from './config.js';

export function applyShot(game, shot, seed) {
  const r = rng(seed || 1);
  if (shot === 'start') {
    game.state = 'menu';
    game.board = new Board(r);
    return;
  }
  if (shot === 'play') {
    game.state = 'playing';
    game.board = Board.staged(r);
    game.startedAt = performance.now() - 92000;
    return;
  }
  if (shot === 'end') {
    game.state = 'over';
    game.board = Board.staged(r);
    game.board.score = 3420;
    game.board.wordsFound = 27;
    game.board.wordsCleared = 27;
    game.board.bestCombo = 4;
    game.board.combo = 0;
    game.board.longestWord = 'PLANET';
    game.board.level = 6;
    game.board.falling = null;
    return;
  }
}
