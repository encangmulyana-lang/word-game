// Word Reactor: the loop. One canvas, one world, one animation frame. A
// ?shot=start|play|end&seed=N query stages a deterministic scene for the
// screenshots; without it, the game opens on its title screen.
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const world = new World(seed);
const screen = { startButton: null, submitButton: null, restartButton: null };
attachInput(canvas, world, screen);

if (shot) stageShot(shot, world);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  world.step(dt);
  draw(ctx, world, screen);
  const word = world.currentWord();
  status.textContent = world.phase === 'play'
    ? `Score ${world.score}. ${Math.ceil(world.timeLeft)} seconds left. ${word === '' ? 'Pick tiles to spell a word.' : `Your word: ${word}.`}`
    : world.phase === 'over'
      ? `Game over. Final score ${world.score}.`
      : 'Word Reactor. Chain adjacent letters into words, press Enter to start.';
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
