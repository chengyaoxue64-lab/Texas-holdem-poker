import { RANK_VALUES, cardValue } from './cards.js';

export const HAND_RANKS = Object.freeze({
  'High Card': 0,
  'One Pair': 1,
  'Two Pair': 2,
  'Three of a Kind': 3,
  Straight: 4,
  Flush: 5,
  'Full House': 6,
  'Four of a Kind': 7,
  'Straight Flush': 8,
  'Royal Flush': 9
});

const HAND_NAMES = Object.entries(HAND_RANKS).reduce((accumulator, [name, value]) => {
  accumulator[value] = name;
  return accumulator;
}, []);

export function evaluateBestHand(cards) {
  if (!Array.isArray(cards) || cards.length < 5) {
    throw new Error('At least five cards are required to evaluate a poker hand.');
  }

  const hands = combinations(cards, 5).map(evaluateFiveCardHand);
  return hands.sort(compareHands).at(-1);
}

export function compareHands(left, right) {
  if (left.value !== right.value) {
    return Math.sign(left.value - right.value);
  }

  const length = Math.max(left.tiebreakers.length, right.tiebreakers.length);
  for (let index = 0; index < length; index += 1) {
    const leftValue = left.tiebreakers[index] ?? 0;
    const rightValue = right.tiebreakers[index] ?? 0;
    if (leftValue !== rightValue) {
      return Math.sign(leftValue - rightValue);
    }
  }

  return 0;
}

export function describeHand(cards) {
  return evaluateBestHand(cards).name;
}

function evaluateFiveCardHand(cards) {
  const values = cards.map(cardValue).sort(descending);
  const counts = countRanks(values);
  const groups = [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((left, right) => right.count - left.count || right.value - left.value);
  const flush = cards.every((card) => card.suit === cards[0].suit);
  const straightHigh = getStraightHigh(values);

  if (flush && straightHigh === RANK_VALUES.A) {
    return createResult('Royal Flush', [RANK_VALUES.A], cards);
  }

  if (flush && straightHigh) {
    return createResult('Straight Flush', [straightHigh], cards);
  }

  if (groups[0].count === 4) {
    return createResult('Four of a Kind', [groups[0].value, groups[1].value], cards);
  }

  if (groups[0].count === 3 && groups[1].count === 2) {
    return createResult('Full House', [groups[0].value, groups[1].value], cards);
  }

  if (flush) {
    return createResult('Flush', values, cards);
  }

  if (straightHigh) {
    return createResult('Straight', [straightHigh], cards);
  }

  if (groups[0].count === 3) {
    const kickers = groups.filter((group) => group.count === 1).map((group) => group.value).sort(descending);
    return createResult('Three of a Kind', [groups[0].value, ...kickers], cards);
  }

  if (groups[0].count === 2 && groups[1].count === 2) {
    const pairs = groups.filter((group) => group.count === 2).map((group) => group.value).sort(descending);
    const kicker = groups.find((group) => group.count === 1).value;
    return createResult('Two Pair', [...pairs, kicker], cards);
  }

  if (groups[0].count === 2) {
    const kickers = groups.filter((group) => group.count === 1).map((group) => group.value).sort(descending);
    return createResult('One Pair', [groups[0].value, ...kickers], cards);
  }

  return createResult('High Card', values, cards);
}

function createResult(name, tiebreakers, cards) {
  return {
    name,
    value: HAND_RANKS[name],
    label: HAND_NAMES[HAND_RANKS[name]],
    tiebreakers,
    cards: [...cards].sort((left, right) => cardValue(right) - cardValue(left))
  };
}

function countRanks(values) {
  const counts = new Map();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

function getStraightHigh(values) {
  const unique = [...new Set(values)].sort(descending);
  const wheel = [14, 5, 4, 3, 2];

  if (wheel.every((value) => unique.includes(value))) {
    return 5;
  }

  for (let index = 0; index <= unique.length - 5; index += 1) {
    const slice = unique.slice(index, index + 5);
    if (slice[0] - slice[4] === 4) {
      return slice[0];
    }
  }

  return 0;
}

function combinations(items, size) {
  if (size === 0) {
    return [[]];
  }

  if (items.length < size) {
    return [];
  }

  const [first, ...rest] = items;
  const withFirst = combinations(rest, size - 1).map((combo) => [first, ...combo]);
  const withoutFirst = combinations(rest, size);
  return [...withFirst, ...withoutFirst];
}

function descending(left, right) {
  return right - left;
}
