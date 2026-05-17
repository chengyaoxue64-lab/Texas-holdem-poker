import { createDeck, createSeededRandom, shuffleDeck } from './cards.js';
import { decideAIAction } from './ai.js';
import { compareHands, evaluateBestHand } from './evaluator.js';

export const STAGES = ['preflop', 'flop', 'turn', 'river'];
export const STARTING_CHIPS = 1000;
export const MINIMUM_BET = 50;

export function createGame(options = {}) {
  const random = options.random ?? createSeededRandom(options.seed ?? Date.now());
  const deck = shuffleDeck(createDeck(), random);
  const playerCards = deck.splice(0, 2);
  const aiCards = deck.splice(0, 2);

  return {
    deck,
    communityCards: [],
    stage: 'preflop',
    player: {
      cards: playerCards,
      chips: options.playerChips ?? STARTING_CHIPS,
      roundBet: 0,
      folded: false
    },
    ai: {
      cards: aiCards,
      chips: options.aiChips ?? STARTING_CHIPS,
      roundBet: 0,
      folded: false
    },
    pot: 0,
    currentBet: 0,
    minimumBet: MINIMUM_BET,
    winner: null,
    showdown: null,
    message: 'New hand started. You act first.',
    log: ['Cards dealt.']
  };
}

export function restartMatch() {
  return createGame({ playerChips: STARTING_CHIPS, aiChips: STARTING_CHIPS });
}

export function startNextHand(game) {
  return createGame({
    playerChips: game.player.chips,
    aiChips: game.ai.chips
  });
}

export function performPlayerAction(game, action, random = Math.random) {
  if (game.stage === 'ended') {
    return game;
  }

  const next = cloneGame(game);
  const callAmount = getAmountToCall(next, 'player');

  if (action.type === 'fold') {
    return finishByFold(next, 'ai', 'You folded. AI wins the pot.');
  }

  if (action.type === 'check') {
    if (callAmount > 0) {
      return withMessage(next, 'You cannot check while facing a bet.');
    }

    next.log.push('You check.');
    return handleAIResponse(next, random);
  }

  if (action.type === 'call') {
    if (callAmount <= 0) {
      return withMessage(next, 'There is no bet to call.');
    }

    commitChips(next, 'player', callAmount);
    next.log.push(`You call ${Math.min(callAmount, game.player.chips)}.`);
    return settleRoundAfterPlayerCall(next);
  }

  if (action.type === 'bet') {
    if (callAmount > 0) {
      return withMessage(next, 'Call or fold before making a new bet.');
    }

    const amount = sanitizeBet(action.amount, next.player.chips, next.minimumBet);
    if (amount <= 0) {
      return withMessage(next, 'You do not have enough chips to bet.');
    }

    commitChips(next, 'player', amount);
    next.currentBet = next.player.roundBet;
    next.log.push(`You bet ${amount}.`);
    return handleAIResponse(next, random);
  }

  if (action.type === 'all-in') {
    const amount = next.player.chips;
    if (amount <= 0) {
      return withMessage(next, 'You are already all in.');
    }

    commitChips(next, 'player', amount);
    next.currentBet = Math.max(next.currentBet, next.player.roundBet);
    next.log.push(`You move all in for ${amount}.`);
    return handleAIResponse(next, random);
  }

  return withMessage(next, 'Unknown action.');
}

export function getAmountToCall(game, actor) {
  return Math.max(0, game.currentBet - game[actor].roundBet);
}

function handleAIResponse(game, random) {
  const amountToCall = getAmountToCall(game, 'ai');
  const decision = decideAIAction({
    aiCards: game.ai.cards,
    communityCards: game.communityCards,
    aiChips: game.ai.chips,
    pot: game.pot,
    amountToCall,
    minimumBet: game.minimumBet,
    stage: game.stage
  }, random);

  if (decision.type === 'fold') {
    game.log.push('AI folds.');
    return finishByFold(game, 'player', 'AI folded. You win the pot.');
  }

  if (decision.type === 'call') {
    const paid = commitChips(game, 'ai', amountToCall);
    game.log.push(`AI calls ${paid}.`);
    return settleRoundAfterAICall(game);
  }

  if (decision.type === 'bet' || decision.type === 'all-in') {
    const amount = decision.type === 'all-in' ? game.ai.chips : sanitizeBet(decision.amount, game.ai.chips, game.minimumBet);
    const paid = commitChips(game, 'ai', amount);
    game.currentBet = Math.max(game.currentBet, game.ai.roundBet);
    game.message = `AI bets ${paid}. Your move.`;
    game.log.push(`AI bets ${paid}.`);
    return game;
  }

  game.log.push('AI checks.');
  return advanceStageOrShowdown(game);
}

function settleRoundAfterPlayerCall(game) {
  if (game.player.chips === 0 || game.ai.chips === 0) {
    return dealRemainingBoardAndShowdown(game);
  }

  return advanceStageOrShowdown(game);
}

function settleRoundAfterAICall(game) {
  if (game.player.chips === 0 || game.ai.chips === 0) {
    return dealRemainingBoardAndShowdown(game);
  }

  return advanceStageOrShowdown(game);
}

function advanceStageOrShowdown(game) {
  if (game.stage === 'river') {
    return finishByShowdown(game);
  }

  const nextStage = STAGES[STAGES.indexOf(game.stage) + 1];
  resetRoundBets(game);
  game.stage = nextStage;

  if (nextStage === 'flop') {
    dealCommunityCards(game, 3);
    game.message = 'Flop is out. Your move.';
    game.log.push('Flop dealt.');
  } else if (nextStage === 'turn') {
    dealCommunityCards(game, 1);
    game.message = 'Turn is out. Your move.';
    game.log.push('Turn dealt.');
  } else if (nextStage === 'river') {
    dealCommunityCards(game, 1);
    game.message = 'River is out. Last betting round.';
    game.log.push('River dealt.');
  }

  return game;
}

function dealRemainingBoardAndShowdown(game) {
  while (game.communityCards.length < 5) {
    dealCommunityCards(game, game.communityCards.length === 0 ? 3 : 1);
  }

  game.log.push('All-in called. Remaining board dealt.');
  return finishByShowdown(game);
}

function finishByShowdown(game) {
  const playerHand = evaluateBestHand([...game.player.cards, ...game.communityCards]);
  const aiHand = evaluateBestHand([...game.ai.cards, ...game.communityCards]);
  const comparison = compareHands(playerHand, aiHand);

  game.stage = 'ended';
  game.showdown = { playerHand, aiHand };

  if (comparison > 0) {
    game.player.chips += game.pot;
    game.winner = 'player';
    game.message = `Showdown: you win with ${playerHand.name}.`;
    game.log.push(`You win the pot with ${playerHand.name}.`);
  } else if (comparison < 0) {
    game.ai.chips += game.pot;
    game.winner = 'ai';
    game.message = `Showdown: AI wins with ${aiHand.name}.`;
    game.log.push(`AI wins the pot with ${aiHand.name}.`);
  } else {
    const playerShare = Math.floor(game.pot / 2);
    const aiShare = game.pot - playerShare;
    game.player.chips += playerShare;
    game.ai.chips += aiShare;
    game.winner = 'tie';
    game.message = `Showdown: split pot. Both players show ${playerHand.name}.`;
    game.log.push('Pot is split.');
  }

  game.pot = 0;
  resetRoundBets(game);
  return game;
}

function finishByFold(game, winner, message) {
  game[winner].chips += game.pot;
  game.stage = 'ended';
  game.winner = winner;
  game.message = message;
  game.pot = 0;
  resetRoundBets(game);
  game.log.push(message);
  return game;
}

function dealCommunityCards(game, count) {
  game.communityCards.push(...game.deck.splice(0, count));
}

function commitChips(game, actor, requestedAmount) {
  const amount = Math.min(Math.max(0, requestedAmount), game[actor].chips);
  game[actor].chips -= amount;
  game[actor].roundBet += amount;
  game.pot += amount;
  return amount;
}

function sanitizeBet(amount, availableChips, minimumBet) {
  const numeric = Number.isFinite(Number(amount)) ? Math.floor(Number(amount)) : minimumBet;
  if (availableChips <= 0) {
    return 0;
  }
  if (availableChips < minimumBet) {
    return availableChips;
  }
  return Math.min(availableChips, Math.max(minimumBet, numeric));
}

function resetRoundBets(game) {
  game.currentBet = 0;
  game.player.roundBet = 0;
  game.ai.roundBet = 0;
}

function withMessage(game, message) {
  game.message = message;
  game.log.push(message);
  return game;
}

function cloneGame(game) {
  return {
    ...game,
    deck: game.deck.map((card) => ({ ...card })),
    communityCards: game.communityCards.map((card) => ({ ...card })),
    player: {
      ...game.player,
      cards: game.player.cards.map((card) => ({ ...card }))
    },
    ai: {
      ...game.ai,
      cards: game.ai.cards.map((card) => ({ ...card }))
    },
    showdown: game.showdown
      ? {
          playerHand: { ...game.showdown.playerHand },
          aiHand: { ...game.showdown.aiHand }
        }
      : null,
    log: [...game.log]
  };
}
