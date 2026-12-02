// The screenshot scenes behind ?shot=start|play|end&seed=N. Each one plays
// the real rules forward from a fresh board: the autopilot finds the best
// word on the board (longest, then highest value), chains it, submits it,
// and repeats — so the frame is what a real game looks like and the same
// seed always gives the same frame.
import { findWordPath } from './world.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';

const START_STEPS = 30;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const STEP = 1 / 30;

/** Play one autopilot word: find it, chain it, submit it. */
function playOneWord(world) {
  const path = findWordPath(world);
  if (!path) return false;
  for (const index of path) world.select(index);
  world.submit();
  return true;
}

/** Run the world forward `seconds` of game time, playing a word every so often. */
function playForward(world, seconds, wordsPerSecond) {
  let sinceWord = 0;
  for (let t = 0; t < seconds; t += STEP) {
    world.step(STEP);
    if (world.phase !== PHASE_PLAY) break;
    sinceWord += STEP;
    if (sinceWord >= 1 / wordsPerSecond) {
      sinceWord = 0;
      playOneWord(world);
    }
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_STEPS; i += 1) world.step(STEP);
    world.phase = PHASE_TITLE;
    return { screen: PHASE_TITLE };
  }
  world.start();
  if (name === 'end') {
    playForward(world, END_LIMIT_SECONDS, 2.5);
    if (world.phase === PHASE_PLAY) world.timeLeft = 0;
    world.step(STEP);
    return { screen: PHASE_OVER };
  }
  playForward(world, PLAY_SECONDS, 2);
  return { screen: PHASE_PLAY };
}
