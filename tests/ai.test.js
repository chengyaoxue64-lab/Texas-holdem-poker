import test from 'node:test';
import assert from 'node:assert/strict';
import { decideAIAction } from '../src/ai.js';

const c = (rank, suit) => ({ rank, suit });

test('AI folds weak hands to expensive pressure', () => {
  const decision = decideAIAction({
    aiCards: [c('7', 'clubs'), c('2', 'diamonds')],
    communityCards: [c('A', 'spades'), c('K', 'hearts'), c('9', 'clubs')],
    aiChips: 800,
    pot: 60,
    amountToCall: 300,
    minimumBet: 50,
    stage: 'flop'
  }, () => 0.99);

  assert.equal(decision.type, 'fold');
});

test('AI calls with strong made hands', () => {
  const decision = decideAIAction({
    aiCards: [c('A', 'clubs'), c('A', 'diamonds')],
    communityCards: [c('A', 'spades'), c('K', 'hearts'), c('9', 'clubs')],
    aiChips: 800,
    pot: 200,
    amountToCall: 100,
    minimumBet: 50,
    stage: 'flop'
  }, () => 0.1);

  assert.equal(decision.type, 'call');
});

test('AI can value bet when checked to with strength', () => {
  const decision = decideAIAction({
    aiCards: [c('K', 'clubs'), c('K', 'diamonds')],
    communityCards: [c('K', 'spades'), c('8', 'hearts'), c('3', 'clubs')],
    aiChips: 800,
    pot: 180,
    amountToCall: 0,
    minimumBet: 50,
    stage: 'flop'
  }, () => 0.1);

  assert.equal(decision.type, 'bet');
  assert.ok(decision.amount >= 50);
});
