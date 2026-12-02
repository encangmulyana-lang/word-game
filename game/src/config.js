// Word Reactor: the numbers that tune the game. One place for the grid, the
// clock, the scoring and the look, so a tweak here is a tweak everywhere.
export const GRID_COLS = 5;
export const GRID_ROWS = 5;
export const MIN_WORD = 3;
export const ROUND_SECONDS = 90;
export const COMBO_WINDOW_SECONDS = 6;
export const MAX_COMBO = 4;

// Points per letter, Scrabble values: rare letters pay for being hard to use.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// How often each letter appears when a tile is dealt, Scrabble tile counts.
// Vowels and common consonants dominate, so real words are usually on the board.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

// Word-length multiplier: longer words pay more than the sum of their letters.
export function lengthMultiplier(wordLength) {
  if (wordLength <= 3) return 1;
  if (wordLength === 4) return 1.5;
  if (wordLength === 5) return 2;
  if (wordLength === 6) return 2.5;
  return 3;
}

// Combo multiplier: words found quickly one after another pay more.
export function comboMultiplier(combo) {
  if (combo <= 1) return 1;
  if (combo === 2) return 1.5;
  if (combo === 3) return 2;
  return 2.5;
}

// A charged tile is worth three times its letter value, and it is the spark
// of the chain reaction: clearing a word that holds one also clears the tiles
// touching it, and a charged tile caught in that blast chains further.
export const CHARGED_VALUE = 3;
export const CHARGED_AT_START = 2;

// Canvas and layout: the game is drawn for a 1280 by 720 frame.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GRID_X = 96;
export const GRID_Y = 118;
export const TILE = 92;
export const TILE_GAP = 8;
export const PANEL_X = 648;
export const PANEL_WIDTH = 536;

export const COLORS = {
  background: '#141a2e',
  backgroundEdge: '#0d1120',
  panel: '#1c2340',
  panelEdge: '#2c3763',
  tile: '#f2e9d8',
  tileEdge: '#c9b98f',
  tileText: '#232946',
  tileValue: '#7a6a45',
  charged: '#ffc53d',
  chargedEdge: '#e09e00',
  chargedText: '#4a3200',
  selected: '#7ee081',
  selectedEdge: '#2f9e44',
  path: '#7ee081',
  invalid: '#ff6b6b',
  title: '#ffd166',
  text: '#eef1ff',
  muted: '#9aa5c8',
  accent: '#6ec6ff',
  button: '#2f9e44',
  buttonText: '#ffffff',
};
