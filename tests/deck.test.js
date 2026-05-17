import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeck, shuffleDeck } from '../src/cards.js';

test('creates a standard 52-card deck with unique cards', () => {
  const deck = createDeck();
  const unique = new Set(deck.map((card) => `${card.rank}-${card.suit}`));

  assert.equal(deck.length, 52);
  assert.equal(unique.size, 52);
});

test('shuffle keeps the same card set and does not mutate the original deck', () => {
  const deck = createDeck();
  const shuffled = shuffleDeck(deck, () => 0.42);

  assert.notEqual(shuffled, deck);
  assert.deepEqual(new Set(shuffled.map((card) => `${card.rank}-${card.suit}`)), new Set(deck.map((card) => `${card.rank}-${card.suit}`)));
});
