import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, performPlayerAction } from '../src/gameState.js';

test('new game deals hole cards, keeps community empty, and starts preflop', () => {
  const game = createGame({ seed: 3 });

  assert.equal(game.player.cards.length, 2);
  assert.equal(game.ai.cards.length, 2);
  assert.equal(game.communityCards.length, 0);
  assert.equal(game.stage, 'preflop');
  assert.equal(game.pot, 0);
});

test('checking through the first round reveals the flop', () => {
  const game = createGame({ seed: 4 });
  const next = performPlayerAction(game, { type: 'check' }, () => 0.99);

  assert.equal(next.stage, 'flop');
  assert.equal(next.communityCards.length, 3);
  assert.equal(next.currentBet, 0);
});

test('folding awards the pot to AI and ends the hand', () => {
  const game = createGame({ seed: 11 });
  const afterBet = performPlayerAction(game, { type: 'bet', amount: 100 }, () => 0.1);
  const folded = performPlayerAction(afterBet, { type: 'fold' }, () => 0.5);

  assert.equal(folded.stage, 'ended');
  assert.equal(folded.winner, 'ai');
  assert.equal(folded.pot, 0);
});
