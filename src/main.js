import { cardLabel, isRedSuit } from './cards.js';
import { createGame, getAmountToCall, performPlayerAction, startNextHand, restartMatch } from './gameState.js';

let game = createGame();
let betAmount = 50;

const app = document.querySelector('#app');

render();

function render() {
  const amountToCall = getAmountToCall(game, 'player');
  const ended = game.stage === 'ended';
  const canCheck = !ended && amountToCall === 0;
  const canCall = !ended && amountToCall > 0;
  const canBet = !ended && amountToCall === 0 && game.player.chips > 0;
  const canFold = !ended;
  const canAllIn = !ended && game.player.chips > 0;

  app.innerHTML = `
    <section class="table-shell">
      <header class="top-bar">
        <div>
          <p class="eyebrow">Texas Hold'em</p>
          <h1>Heads-Up Poker</h1>
        </div>
        <div class="stage-pill">${stageLabel(game.stage)}</div>
      </header>

      <section class="scoreboard" aria-label="Game status">
        ${stat('You', `$${game.player.chips}`)}
        ${stat('Pot', `$${game.pot}`)}
        ${stat('AI', `$${game.ai.chips}`)}
        ${stat('To Call', `$${amountToCall}`)}
      </section>

      <section class="felt">
        <div class="seat ai-seat">
          <div class="seat-meta">
            <span>AI Dealer</span>
            <strong>$${game.ai.chips}</strong>
          </div>
          <div class="cards">${renderCards(game.ai.cards, !ended)}</div>
          ${renderShowdownHand('AI', game.showdown?.aiHand)}
        </div>

        <div class="board">
          <div class="pot">Pot <strong>$${game.pot}</strong></div>
          <div class="community">${renderCommunityCards()}</div>
          <p class="message">${game.message}</p>
        </div>

        <div class="seat player-seat">
          <div class="seat-meta">
            <span>You</span>
            <strong>$${game.player.chips}</strong>
          </div>
          <div class="cards">${renderCards(game.player.cards)}</div>
          ${renderShowdownHand('You', game.showdown?.playerHand)}
        </div>
      </section>

      <section class="controls">
        <label class="bet-control">
          <span>Bet</span>
          <input id="betAmount" type="number" min="10" step="10" value="${betAmount}" ${canBet ? '' : 'disabled'} />
        </label>
        <button data-action="check" ${canCheck ? '' : 'disabled'}>Check</button>
        <button data-action="bet" ${canBet ? '' : 'disabled'}>Bet</button>
        <button data-action="call" ${canCall ? '' : 'disabled'}>Call</button>
        <button data-action="fold" class="danger" ${canFold ? '' : 'disabled'}>Fold</button>
        <button data-action="all-in" class="gold" ${canAllIn ? '' : 'disabled'}>All in</button>
        <button data-action="next-hand" ${ended ? '' : 'disabled'}>Next hand</button>
        <button data-action="restart" class="secondary">Restart</button>
      </section>

      <aside class="log">
        <h2>Hand Log</h2>
        <ol>${game.log.slice(-8).map((entry) => `<li>${entry}</li>`).join('')}</ol>
      </aside>
    </section>
  `;

  bindEvents();
}

function bindEvents() {
  const input = document.querySelector('#betAmount');
  input?.addEventListener('input', (event) => {
    betAmount = Number(event.target.value);
  });

  document.querySelectorAll('button[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;

      if (action === 'next-hand') {
        game = startNextHand(game);
      } else if (action === 'restart') {
        game = restartMatch();
      } else if (action === 'bet') {
        game = performPlayerAction(game, { type: 'bet', amount: betAmount });
      } else {
        game = performPlayerAction(game, { type: action });
      }

      render();
    });
  });
}

function renderCards(cards, hidden = false) {
  return cards
    .map((card) => {
      if (hidden) {
        return '<span class="card back" aria-label="Hidden card"></span>';
      }

      const red = isRedSuit(card.suit) ? ' red' : '';
      return `<span class="card${red}"><span>${card.rank}</span><span>${cardLabel(card).slice(card.rank.length)}</span></span>`;
    })
    .join('');
}

function renderCommunityCards() {
  const placeholders = Array.from({ length: Math.max(0, 5 - game.communityCards.length) }, () => '<span class="card empty"></span>');
  return `${renderCards(game.communityCards)}${placeholders.join('')}`;
}

function renderShowdownHand(owner, hand) {
  if (!hand) {
    return '';
  }

  return `<p class="hand-result">${owner}: ${hand.name}</p>`;
}

function stat(label, value) {
  return `
    <div class="stat">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `;
}

function stageLabel(stage) {
  const labels = {
    preflop: 'Preflop',
    flop: 'Flop',
    turn: 'Turn',
    river: 'River',
    ended: 'Showdown'
  };

  return labels[stage] ?? stage;
}
