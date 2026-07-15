const canvas = document.getElementById('game-canvas');

let game = new Game();
const renderer = new CanvasRenderer(canvas, game);
const input = new KeyboardInput(game);

let paused = false;
input.onPauseToggle = () => {
  paused = !paused;
};
input.attach();

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && game.gameOver) {
    game = new Game();
    input.game = game;
    renderer.game = game;
  }
});

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(now - lastTime, 100);
  lastTime = now;

  if (!paused && !game.gameOver) {
    input.update(dt);
    game.update(dt);
  }
  renderer.render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
