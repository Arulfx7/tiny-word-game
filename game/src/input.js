// WORDFALL — input.js
// One clear job: keyboard and mouse controls, wired to the game.
export class Input {
  constructor(game, canvas) {
    this.game = game;
    this.keys = new Set();
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) {
        if (e.key === 'ArrowDown') game.softDrop = true;
        return;
      }
      this.keys.add(e.key);
      game.audio.ensure();
      switch (e.key) {
        case 'ArrowLeft': case 'a': case 'A': game.moveTile(-1); break;
        case 'ArrowRight': case 'd': case 'D': game.moveTile(1); break;
        case 'ArrowDown': case 's': case 'S': game.softDrop = true; break;
        case ' ': game.hardDrop(); break;
        case 'Enter': game.confirm(); break;
        case 'p': case 'P': game.togglePause(); break;
        case 'm': case 'M': game.audio.muted = !game.audio.muted; break;
        case 'r': case 'R': game.restart(); break;
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key);
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') game.softDrop = false;
    });
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      game.audio.ensure();
      game.click(x, y);
    });
  }
}
