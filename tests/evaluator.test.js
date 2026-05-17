import test from 'node:test';
import assert from 'node:assert/strict';
import { compareHands, evaluateBestHand } from '../src/evaluator.js';

const c = (rank, suit) => ({ rank, suit });

test('evaluates every Texas Holdem hand category', () => {
  const cases = [
    ['High Card', [c('A', 'spades'), c('K', 'hearts'), c('9', 'clubs'), c('7', 'diamonds'), c('4', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['One Pair', [c('A', 'spades'), c('A', 'hearts'), c('9', 'clubs'), c('7', 'diamonds'), c('4', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['Two Pair', [c('A', 'spades'), c('A', 'hearts'), c('9', 'clubs'), c('9', 'diamonds'), c('4', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['Three of a Kind', [c('A', 'spades'), c('A', 'hearts'), c('A', 'clubs'), c('9', 'diamonds'), c('4', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['Straight', [c('A', 'spades'), c('K', 'hearts'), c('Q', 'clubs'), c('J', 'diamonds'), c('10', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['Flush', [c('A', 'spades'), c('J', 'spades'), c('9', 'spades'), c('7', 'spades'), c('4', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['Full House', [c('A', 'spades'), c('A', 'hearts'), c('A', 'clubs'), c('9', 'diamonds'), c('9', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['Four of a Kind', [c('A', 'spades'), c('A', 'hearts'), c('A', 'clubs'), c('A', 'diamonds'), c('9', 'spades'), c('3', 'hearts'), c('2', 'clubs')]],
    ['Straight Flush', [c('9', 'spades'), c('8', 'spades'), c('7', 'spades'), c('6', 'spades'), c('5', 'spades'), c('A', 'hearts'), c('2', 'clubs')]],
    ['Royal Flush', [c('A', 'spades'), c('K', 'spades'), c('Q', 'spades'), c('J', 'spades'), c('10', 'spades'), c('3', 'hearts'), c('2', 'clubs')]]
  ];

  for (const [expectedName, cards] of cases) {
    assert.equal(evaluateBestHand(cards).name, expectedName);
  }
});

test('handles ace-low wheel straight without treating it as ace-high', () => {
  const result = evaluateBestHand([
    c('A', 'spades'),
    c('5', 'hearts'),
    c('4', 'clubs'),
    c('3', 'diamonds'),
    c('2', 'spades'),
    c('K', 'hearts'),
    c('9', 'clubs')
  ]);

  assert.equal(result.name, 'Straight');
  assert.deepEqual(result.tiebreakers, [5]);
});

test('compares hands by category and kickers', () => {
  const pairAcesKing = evaluateBestHand([
    c('A', 'spades'),
    c('A', 'hearts'),
    c('K', 'clubs'),
    c('8', 'diamonds'),
    c('5', 'spades'),
    c('3', 'hearts'),
    c('2', 'clubs')
  ]);
  const pairAcesQueen = evaluateBestHand([
    c('A', 'clubs'),
    c('A', 'diamonds'),
    c('Q', 'clubs'),
    c('8', 'hearts'),
    c('5', 'clubs'),
    c('3', 'spades'),
    c('2', 'diamonds')
  ]);
  const flush = evaluateBestHand([
    c('A', 'spades'),
    c('J', 'spades'),
    c('9', 'spades'),
    c('7', 'spades'),
    c('4', 'spades'),
    c('3', 'hearts'),
    c('2', 'clubs')
  ]);

  assert.equal(compareHands(pairAcesKing, pairAcesQueen), 1);
  assert.equal(compareHands(pairAcesQueen, pairAcesKing), -1);
  assert.equal(compareHands(flush, pairAcesKing), 1);
});
