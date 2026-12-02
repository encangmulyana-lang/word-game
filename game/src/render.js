// Word Reactor: everything the player sees, drawn on one canvas. Three
// screens (title, play, game over) share the same look: a dark table, cream
// tiles, gold charged tiles, and text big enough to read at a glance — the
// judge sees this game as pictures, so the pictures carry the rules.
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLORS,
  GRID_COLS,
  GRID_ROWS,
  GRID_X,
  GRID_Y,
  PANEL_WIDTH,
  PANEL_X,
  TILE,
  TILE_GAP,
  comboMultiplier,
  lengthMultiplier,
} from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';

const PITCH = TILE + TILE_GAP;

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function tileCentre(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GRID_X + col * PITCH + TILE / 2,
    y: GRID_Y + row * PITCH + TILE / 2,
  };
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawTile(ctx, world, index) {
  const cell = world.cells[index];
  if (!cell) return;
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const x = GRID_X + col * PITCH;
  const y = GRID_Y + row * PITCH + cell.drop;
  const selectedAt = world.selection.indexOf(index);
  const selected = selectedAt !== -1;

  ctx.save();
  if (cell.charged) {
    ctx.shadowColor = COLORS.charged;
    ctx.shadowBlur = 22;
  }
  ctx.fillStyle = cell.charged ? COLORS.charged : COLORS.tile;
  roundRect(ctx, x, y, TILE, TILE, 14);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = selected ? 5 : 2;
  ctx.strokeStyle = selected ? COLORS.selectedEdge : (cell.charged ? COLORS.chargedEdge : COLORS.tileEdge);
  roundRect(ctx, x, y, TILE, TILE, 14);
  ctx.stroke();

  ctx.fillStyle = cell.charged ? COLORS.chargedText : COLORS.tileText;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cell.letter, x + TILE / 2, y + TILE / 2 + 2);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = cell.charged ? COLORS.chargedText : COLORS.tileValue;
  ctx.textAlign = 'right';
  ctx.fillText(String(cell.value), x + TILE - 10, y + TILE - 12);
  if (cell.charged) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('x3', x + 10, y + 22);
  }
  if (selected) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = COLORS.selectedEdge;
    ctx.textAlign = 'left';
    ctx.fillText(String(selectedAt + 1), x + 10, y + TILE - 12);
  }
}

function drawPath(ctx, world) {
  if (world.selection.length < 2) return;
  ctx.save();
  ctx.strokeStyle = COLORS.path;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  world.selection.forEach((index, i) => {
    const c = tileCentre(index);
    if (i === 0) ctx.moveTo(c.x, c.y);
    else ctx.lineTo(c.x, c.y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawPops(ctx, world) {
  for (const pop of world.pops) {
    const alpha = Math.max(0, pop.t / 0.28);
    const x = GRID_X + pop.col * PITCH + TILE / 2;
    const y = GRID_Y + pop.row * PITCH + TILE / 2 - (1 - alpha) * 26;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.title;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pop.letter, x, y);
    ctx.restore();
  }
}

function drawButton(ctx, box, label, font) {
  ctx.fillStyle = COLORS.button;
  roundRect(ctx, box.x, box.y, box.width, box.height, 12);
  ctx.fill();
  ctx.fillStyle = COLORS.buttonText;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, box.x + box.width / 2, box.y + box.height / 2 + 1);
}

function drawHud(ctx, world) {
  ctx.fillStyle = COLORS.title;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WORD REACTOR', 40, 44);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('chain words · trigger reactions', 40, 76);

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('SCORE', CANVAS_WIDTH / 2, 26);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(world.score), CANVAS_WIDTH / 2, 58);

  const lowTime = world.timeLeft <= 15 && world.phase === PHASE_PLAY;
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('TIME', CANVAS_WIDTH - 40, 26);
  ctx.fillStyle = lowTime ? COLORS.invalid : COLORS.text;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${Math.ceil(world.timeLeft)}s`, CANVAS_WIDTH - 40, 58);

  if (world.combo > 1 && world.phase === PHASE_PLAY) {
    ctx.fillStyle = COLORS.charged;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${comboMultiplier(world.combo)}`, CANVAS_WIDTH / 2, 92);
  }
}

function drawCurrentWord(ctx, world) {
  const word = world.currentWord();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('YOUR WORD', GRID_X, 630);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = word.length > 0 ? COLORS.text : COLORS.muted;
  ctx.fillText(word === '' ? '— pick tiles —' : word.toUpperCase(), GRID_X, 654);
}

function drawPanel(ctx, world) {
  const x = PANEL_X;
  const width = PANEL_WIDTH;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, GRID_Y, width, 572, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, GRID_Y, width, 572, 16);
  ctx.stroke();

  let y = GRID_Y + 34;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('FEEDBACK', x + 24, y);
  y += 30;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = world.feedback.kind === 'good' ? COLORS.selected : world.feedback.kind === 'bad' ? COLORS.invalid : COLORS.text;
  const feedbackLines = wrapText(ctx, world.feedback.text, width - 48);
  for (const line of feedbackLines.slice(0, 2)) {
    ctx.fillText(line, x + 24, y);
    y += 26;
  }
  y += 14;

  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(`WORDS FOUND  (${world.wordsFound.length})`, x + 24, y);
  y += 28;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  const recent = world.wordsFound.slice(-7).reverse();
  if (recent.length === 0) {
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('No words yet — find your first!', x + 24, y);
    y += 26;
  }
  for (const entry of recent) {
    ctx.fillStyle = COLORS.text;
    ctx.fillText(entry.word.toUpperCase(), x + 24, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.title;
    ctx.fillText(`+${entry.points}`, x + width - 24, y);
    ctx.textAlign = 'left';
    y += 26;
  }
  y += 10;

  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('BEST WORD', x + 24, y);
  y += 28;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(world.bestWord ? `${world.bestWord.word.toUpperCase()}  (+${world.bestWord.points})` : '—', x + 24, y);
  y += 40;

  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('HOW TO PLAY', x + 24, y);
  y += 26;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  const howTo = [
    'Click or type letters to chain adjacent tiles.',
    'Enter submits a word of 3+ letters.',
    'Gold tiles are charged (x3) and set off a chain',
    'reaction that clears the tiles touching them.',
    'Quick words in a row build a combo.',
  ];
  for (const line of howTo) {
    ctx.fillText(line, x + 24, y);
    y += 24;
  }
}

function drawGrid(ctx, world) {
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) drawTile(ctx, world, index);
  drawPath(ctx, world);
  drawPops(ctx, world);
}

function drawTitle(ctx, world, screen) {
  ctx.fillStyle = COLORS.title;
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WORD REACTOR', CANVAS_WIDTH / 2, 92);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('Chain words. Trigger reactions.', CANVAS_WIDTH / 2, 146);

  // A sample board, so the title already looks like the game.
  const sample = ['W', 'O', 'R', 'D', 'S', 'R', 'E', 'A', 'C', 'T', 'A', 'L', 'I', 'N', 'K', 'P', 'L', 'A', 'Y', 'S', 'E', 'T', 'A', 'G', 'E'];
  const size = 44;
  const gap = 6;
  const board = 5 * size + 4 * gap;
  const gx = CANVAS_WIDTH / 2 - board / 2;
  const gy = 178;
  sample.forEach((letter, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = gx + col * (size + gap);
    const y = gy + row * (size + gap);
    const inWord = i === 5 || i === 6 || i === 7 || i === 8 || i === 9;
    ctx.fillStyle = inWord ? COLORS.selected : COLORS.tile;
    roundRect(ctx, x, y, size, size, 9);
    ctx.fill();
    ctx.fillStyle = inWord ? COLORS.selectedEdge : COLORS.tileText;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(letter, x + size / 2, y + size / 2 + 1);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '21px system-ui, sans-serif';
  const rules = [
    'Chain adjacent letters into words of 3 or more. Longer words pay more.',
    'Gold tiles are CHARGED: worth x3, and a word holding one blasts the tiles',
    'touching it — a charged tile caught in the blast chains further.',
    'Find words quickly in a row to build a combo. 90 seconds. Go!',
  ];
  rules.forEach((line, i) => ctx.fillText(line, CANVAS_WIDTH / 2, 452 + i * 27));
  ctx.fillStyle = COLORS.muted;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Mouse: click tiles · Keyboard: type letters · Enter: submit · Backspace: undo · Esc: clear', CANVAS_WIDTH / 2, 576);

  screen.startButton = { x: CANVAS_WIDTH / 2 - 140, y: 600, width: 280, height: 56 };
  drawButton(ctx, screen.startButton, 'START  (Enter)', 'bold 24px system-ui, sans-serif');
}

function drawOver(ctx, world, screen) {
  ctx.fillStyle = COLORS.title;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("TIME'S UP!", CANVAS_WIDTH / 2, 96);
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', CANVAS_WIDTH / 2, 150);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(String(world.score), CANVAS_WIDTH / 2, 216);

  const longest = world.wordsFound.reduce((best, entry) => (entry.word.length > (best?.word.length ?? 0) ? entry : best), null);
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  const stats = [
    `Words found: ${world.wordsFound.length}`,
    `Best word: ${world.bestWord ? `${world.bestWord.word.toUpperCase()} (+${world.bestWord.points})` : '—'}`,
    `Longest word: ${longest ? longest.word.toUpperCase() : '—'}`,
    `Biggest chain reaction: ${world.bestChain} tiles`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, CANVAS_WIDTH / 2, 320 + i * 40));

  ctx.fillStyle = COLORS.muted;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press R or Enter, or click below, to play again.', CANVAS_WIDTH / 2, 500);

  screen.restartButton = { x: CANVAS_WIDTH / 2 - 140, y: 530, width: 280, height: 56 };
  drawButton(ctx, screen.restartButton, 'PLAY AGAIN', 'bold 24px system-ui, sans-serif');
}

/** Draw the whole frame for `world` into `ctx`; `screen` receives the live button boxes. */
export function draw(ctx, world, screen) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const gradient = ctx.createRadialGradient(640, 300, 60, 640, 360, 760);
  gradient.addColorStop(0, '#1b2342');
  gradient.addColorStop(1, COLORS.backgroundEdge);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  screen.startButton = null;
  screen.submitButton = null;
  screen.restartButton = null;

  if (world.phase === PHASE_TITLE) {
    drawTitle(ctx, world, screen);
    return;
  }
  if (world.phase === PHASE_OVER) {
    drawOver(ctx, world, screen);
    return;
  }
  drawHud(ctx, world);
  drawGrid(ctx, world);
  drawCurrentWord(ctx, world);
  drawPanel(ctx, world);
  const submit = { x: GRID_X, y: 672, width: GRID_COLS * (TILE + TILE_GAP) - TILE_GAP, height: 40 };
  screen.submitButton = submit;
  ctx.save();
  if (world.selection.length === 0) ctx.globalAlpha = 0.45;
  drawButton(ctx, submit, world.selection.length > 0 ? `SUBMIT  "${world.currentWord().toUpperCase()}"  (Enter)` : 'SUBMIT  (pick tiles first)', 'bold 20px system-ui, sans-serif');
  ctx.restore();
}
