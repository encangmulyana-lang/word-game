# Word Reactor

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Chain words. Trigger reactions.**

A complete, original word game for the browser. A 5×5 grid of letter tiles;
chain adjacent tiles into words of 3 or more letters, submit them, and watch
the board refill. The twist is the reactor: gold tiles are **charged** — worth
triple points, and a word holding one sets off a **chain reaction** that
clears the tiles touching it, and a charged tile caught in the blast chains
further. Words found quickly in a row build a **combo** that multiplies the
score. 90 seconds per round.

## Rules

- Chain adjacent tiles (including diagonals) into a word of 3–8 letters.
- Longer words pay more: x1 at 3 letters, x1.5 at 4, x2 at 5, x2.5 at 6, x3 at 7+.
- Letter values follow Scrabble (Q and Z pay 10, E and A pay 1).
- Charged (gold) tiles are worth x3 and spark the chain reaction.
- A combo builds when words land within 6 seconds of each other (up to x2.5).
- The round lasts 90 seconds. The board refills from the top after every word.

## Controls

- **Mouse:** click tiles to chain them (click the last tile again to undo),
  click SUBMIT or press Enter to submit the word.
- **Keyboard:** type letters to extend the chain, Enter to submit,
  Backspace to undo one tile, Esc to clear the chain.
- **Start / restart:** click START / PLAY AGAIN, or press Enter (R restarts
  after a round ends).

## Play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) — no install, no network, no sound. The game shows its
rules on the title screen, the round in progress with the words found and the
feedback on every word, and the final score with the best word, the longest
word and the biggest chain reaction when the time runs out.
