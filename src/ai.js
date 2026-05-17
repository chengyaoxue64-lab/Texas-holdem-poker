import { cardValue } from './cards.js';
import { HAND_RANKS, evaluateBestHand } from './evaluator.js';

export function decideAIAction(context, random = Math.random) {
  const strength = estimateStrength(context.aiCards, context.communityCards);
  const pressure = context.amountToCall / Math.max(context.aiChips, 1);
  const potOdds = context.amountToCall / Math.max(context.pot + context.amountToCall, 1);

  if (context.amountToCall > 0) {
    if (context.amountToCall >= context.aiChips) {
      return strength >= 0.76 || potOdds < 0.22 ? { type: 'call', amount: context.aiChips } : { type: 'fold' };
    }

    if (strength >= 0.58 || potOdds <= strength * 0.55) {
      return { type: 'call', amount: context.amountToCall };
    }

    if (strength >= 0.42 && pressure < 0.18 && random() < 0.35) {
      return { type: 'call', amount: context.amountToCall };
    }

    return { type: 'fold' };
  }

  if (context.aiChips <= 0) {
    return { type: 'check' };
  }

  if (strength >= 0.68 || (strength >= 0.5 && random() < 0.3)) {
    const base = Math.max(context.minimumBet, Math.round(context.pot * 0.45));
    const amount = Math.min(context.aiChips, Math.max(context.minimumBet, Math.ceil(base / 10) * 10));
    return { type: amount === context.aiChips ? 'all-in' : 'bet', amount };
  }

  return { type: 'check' };
}

export function estimateStrength(holeCards, communityCards = []) {
  if (holeCards.length + communityCards.length >= 5) {
    const hand = evaluateBestHand([...holeCards, ...communityCards]);
    return normalizeMadeHand(hand.value, hand.tiebreakers);
  }

  const [first, second] = holeCards.map(cardValue).sort((left, right) => right - left);
  const suited = holeCards[0].suit === holeCards[1].suit;
  const paired = first === second;
  const connected = Math.abs(first - second) <= 2;

  let score = (first + second) / 28;
  if (paired) {
    score += first >= 10 ? 0.36 : 0.22;
  }
  if (suited) {
    score += 0.08;
  }
  if (connected) {
    score += 0.06;
  }
  if (first >= 14 && second >= 10) {
    score += 0.12;
  }

  return clamp(score, 0.08, 0.95);
}

function normalizeMadeHand(value, tiebreakers) {
  const madeHandBase = [
    0.14,
    0.3,
    0.46,
    0.7,
    0.62,
    0.76,
    0.84,
    0.92,
    0.97,
    0.99
  ];
  const kickerWeight = (tiebreakers[0] ?? 2) / 280;
  return clamp(madeHandBase[value] + kickerWeight, 0.05, 0.99);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
