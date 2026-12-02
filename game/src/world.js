// Word Reactor: the game itself. A 5 by 5 grid of letter tiles; the player
// chains adjacent tiles into a word, and the word pays. The twist is the
// reactor: charged tiles are worth triple, and a word that holds one sets off
// a chain reaction that clears the tiles touching it, and a charged tile
// caught in the blast chains further. Words found quickly build a combo.
import {
  CHARGED_AT_START,
  CHARGED_VALUE,
  COMBO_WINDOW_SECONDS,
  GRID_COLS,
  GRID_ROWS,
  LETTER_BAG,
  LETTER_VALUES,
  MAX_COMBO,
  MIN_WORD,
  ROUND_SECONDS,
  TILE,
  TILE_GAP,
  comboMultiplier,
  lengthMultiplier,
} from './config.js';
import { isPrefix, isWord } from './words.js';
import { intBelow, makeRng, pick } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

const CELL_COUNT = GRID_COLS * GRID_ROWS;
const DIRECTIONS = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
];

function colOf(index) {
  return index % GRID_COLS;
}
function rowOf(index) {
  return Math.floor(index / GRID_COLS);
}
function indexOf(col, row) {
  return row * GRID_COLS + col;
}

/** The eight cells touching `index`, inside the grid. */
export function neighbours(index) {
  const col = colOf(index);
  const row = rowOf(index);
  const out = [];
  for (const [dc, dr] of DIRECTIONS) {
    const c = col + dc;
    const r = row + dr;
    if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) out.push(indexOf(c, r));
  }
  return out;
}

/** The four orthogonal neighbours of `index`, for the chain reaction. */
function orthogonal(index) {
  const col = colOf(index);
  const row = rowOf(index);
  const out = [];
  if (col > 0) out.push(indexOf(col - 1, row));
  if (col < GRID_COLS - 1) out.push(indexOf(col + 1, row));
  if (row > 0) out.push(indexOf(col, row - 1));
  if (row < GRID_ROWS - 1) out.push(indexOf(col, row + 1));
  return out;
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.rng = makeRng(this.seed);
    this.cells = [];
    for (let i = 0; i < CELL_COUNT; i += 1) this.cells.push(this.dealTile());
    this.selection = [];
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.timeLeft = ROUND_SECONDS;
    this.phase = PHASE_TITLE;
    this.wordsFound = [];
    this.bestWord = null;
    this.bestChain = 0;
    this.wordsSubmitted = 0;
    this.feedback = { text: 'Chain adjacent letters into a word, then Enter to submit.', kind: 'info', until: 0 };
    this.pops = [];
    this.elapsed = 0;
    for (let i = 0; i < CHARGED_AT_START; i += 1) this.chargeRandomTile();
  }

  dealTile() {
    const letter = pick(this.rng, LETTER_BAG);
    return { letter, value: LETTER_VALUES[letter], charged: false, drop: 0 };
  }

  chargeRandomTile() {
    const plain = [];
    for (let i = 0; i < CELL_COUNT; i += 1) {
      if (this.cells[i] && !this.cells[i].charged) plain.push(i);
    }
    if (plain.length === 0) return;
    this.cells[pick(this.rng, plain)].charged = true;
  }

  start() {
    this.reset();
    this.phase = PHASE_PLAY;
  }

  toTitle() {
    this.phase = PHASE_TITLE;
  }

  /** The word the current selection spells, lowercase. */
  currentWord() {
    return this.selection.map((i) => this.cells[i].letter.toLowerCase()).join('');
  }

  canSelect(index) {
    if (this.phase !== PHASE_PLAY) return false;
    if (this.selection.includes(index)) return false;
    if (this.selection.length === 0) return true;
    return neighbours(this.selection[this.selection.length - 1]).includes(index);
  }

  /** Tap a tile: extend the chain, or tap the last tile again to undo it. */
  select(index) {
    if (this.phase !== PHASE_PLAY) return false;
    if (this.selection.length > 0 && this.selection[this.selection.length - 1] === index) {
      this.selection.pop();
      return true;
    }
    if (!this.canSelect(index)) return false;
    this.selection.push(index);
    return true;
  }

  /** Type a letter: extend the chain to a neighbouring tile holding it. */
  selectLetter(letter) {
    if (this.phase !== PHASE_PLAY) return false;
    const upper = letter.toUpperCase();
    const from = this.selection.length === 0
      ? Array.from({ length: CELL_COUNT }, (_, i) => i)
      : neighbours(this.selection[this.selection.length - 1]);
    for (const index of from) {
      if (this.selection.includes(index)) continue;
      if (this.cells[index] && this.cells[index].letter === upper) {
        this.selection.push(index);
        return true;
      }
    }
    return false;
  }

  undo() {
    this.selection.pop();
  }

  clearSelection() {
    this.selection = [];
  }

  /** The chain reaction: from each charged tile in the word, the blast takes
   * every orthogonal neighbour outside the word; a charged tile caught in
   * the blast chains to its own neighbours. Returns the tiles it clears. */
  chainReaction(wordTiles) {
    const wordSet = new Set(wordTiles);
    const cleared = new Set();
    const queue = [];
    for (const index of wordTiles) {
      if (this.cells[index] && this.cells[index].charged) queue.push(index);
    }
    while (queue.length > 0) {
      const from = queue.shift();
      for (const next of orthogonal(from)) {
        if (wordSet.has(next) || cleared.has(next)) continue;
        if (!this.cells[next]) continue;
        cleared.add(next);
        if (this.cells[next].charged) queue.push(next);
      }
    }
    return cleared;
  }

  /** Submit the current chain as a word. Returns true when it was a word. */
  submit() {
    if (this.phase !== PHASE_PLAY) return false;
    if (this.selection.length < MIN_WORD) {
      this.feedback = { text: `Too short — a word needs ${MIN_WORD} letters or more.`, kind: 'bad', until: this.elapsed + 2 };
      this.selection = [];
      return false;
    }
    const word = this.currentWord();
    if (!isWord(word)) {
      this.feedback = { text: `"${word.toUpperCase()}" is not in the dictionary.`, kind: 'bad', until: this.elapsed + 2 };
      this.selection = [];
      return false;
    }
    const wordTiles = [...this.selection];
    let base = 0;
    for (const index of wordTiles) {
      const cell = this.cells[index];
      base += cell.charged ? cell.value * CHARGED_VALUE : cell.value;
    }
    this.combo = this.comboTimer > 0 ? Math.min(this.combo + 1, MAX_COMBO) : 1;
    this.comboTimer = COMBO_WINDOW_SECONDS;
    const points = Math.round(base * lengthMultiplier(word.length) * comboMultiplier(this.combo));

    const reaction = this.chainReaction(wordTiles);
    let chainBonus = 0;
    for (const index of reaction) {
      const cell = this.cells[index];
      chainBonus += cell.charged ? cell.value * CHARGED_VALUE : cell.value;
    }
    this.bestChain = Math.max(this.bestChain, reaction.size);
    const gained = points + chainBonus;
    this.score += gained;
    this.wordsSubmitted += 1;
    const entry = { word, points: gained };
    this.wordsFound.push(entry);
    if (!this.bestWord || gained > this.bestWord.points) this.bestWord = entry;
    const chainText = reaction.size > 0 ? ` Chain reaction +${chainBonus} (${reaction.size} tiles)!` : '';
    const comboText = this.combo > 1 ? ` Combo x${comboMultiplier(this.combo)}!` : '';
    this.feedback = {
      text: `"${word.toUpperCase()}" +${gained}.${comboText}${chainText}`,
      kind: 'good',
      until: this.elapsed + 2.5,
    };

    const cleared = new Set([...wordTiles, ...reaction]);
    for (const index of cleared) {
      const cell = this.cells[index];
      this.pops.push({ col: colOf(index), row: rowOf(index), letter: cell.letter, t: 0.28 });
      this.cells[index] = null;
    }
    this.selection = [];
    this.applyGravity();
    this.chargeRandomTile();
    return true;
  }

  /** Tiles above fall into the gaps; new letters drop in from the top. */
  applyGravity() {
    const pitch = TILE + TILE_GAP;
    for (let col = 0; col < GRID_COLS; col += 1) {
      let write = GRID_ROWS - 1;
      for (let row = GRID_ROWS - 1; row >= 0; row -= 1) {
        const index = indexOf(col, row);
        const cell = this.cells[index];
        if (!cell) continue;
        if (write !== row) {
          cell.drop = -(write - row) * pitch;
          this.cells[indexOf(col, write)] = cell;
          this.cells[index] = null;
        }
        write -= 1;
      }
      for (let row = write; row >= 0; row -= 1) {
        const cell = this.dealTile();
        cell.drop = -(write + 1) * pitch;
        this.cells[indexOf(col, row)] = cell;
      }
    }
  }

  /** Advance the clock and the animations by `dt` seconds. */
  step(dt) {
    this.elapsed += dt;
    for (const cell of this.cells) {
      if (cell && cell.drop !== 0) {
        const move = 900 * dt;
        cell.drop = cell.drop < 0 ? Math.min(0, cell.drop + move) : Math.max(0, cell.drop - move);
      }
    }
    for (const pop of this.pops) pop.t -= dt;
    this.pops = this.pops.filter((pop) => pop.t > 0);
    if (this.phase !== PHASE_PLAY) return;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.phase = PHASE_OVER;
      this.selection = [];
    }
  }
}

/**
 * Find the best word path on the grid right now: a depth-first search over
 * adjacent tiles, pruned the moment its letters stop starting any word.
 * Returns the path (cell indices) of the longest, then highest-value word,
 * or null when no word of 3 letters or more is on the board.
 */
export function findWordPath(world) {
  let best = null;
  let bestScore = -1;
  const visited = new Set();
  const path = [];
  const letters = [];

  function scoreOf(wordPath) {
    let sum = 0;
    for (const index of wordPath) sum += world.cells[index].value;
    return wordPath.length * 100 + sum;
  }

  function search(index) {
    visited.add(index);
    path.push(index);
    letters.push(world.cells[index].letter.toLowerCase());
    const text = letters.join('');
    if (text.length >= MIN_WORD && isWord(text)) {
      const score = scoreOf(path);
      if (score > bestScore) {
        bestScore = score;
        best = [...path];
      }
    }
    if (isPrefix(text)) {
      for (const next of neighbours(index)) {
        if (!visited.has(next) && world.cells[next]) search(next);
      }
    }
    path.pop();
    letters.pop();
    visited.delete(index);
  }

  for (let start = 0; start < CELL_COUNT; start += 1) {
    if (world.cells[start]) search(start);
  }
  return best;
}
