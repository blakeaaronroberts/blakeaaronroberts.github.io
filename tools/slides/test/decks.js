// Decks the BUG8 tests render: the sample deck and one with every kind of block.
import { SAMPLE_DECK } from "../src/insert.js";

export { createDeck } from "../src/deck.js";

export const SAMPLE_DECKS = [
  SAMPLE_DECK,
  "---\nmarp: true\npaginate: true\n---\n\n# A\n\n- x\n  - y\n\n1. z\n\n> q\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n![w:200](p.png)\n\n---\n\n```js\nlet a = 1;\n```\n\n$$\nS = A\n$$\n\n```circuit\nfull-adder\n```\n\nSetext\n---\n",
];
