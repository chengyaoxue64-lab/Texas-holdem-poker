# Texas Hold'em Poker Game

A browser-playable heads-up Texas Hold'em mini game. You play against a basic AI opponent through preflop, flop, turn, river, and showdown.

This repository uses a zero-dependency browser build so it can run in constrained environments. The project still exposes standard npm scripts for local development, testing, and building.

## Features

- Player vs AI computer
- Full hand flow: shuffle, deal hole cards, flop, turn, river, showdown
- Player actions: check, bet, call, fold, all in
- AI decisions based on hand strength, pot pressure, and simple betting thresholds
- Chip counts, pot, current stage, community cards, hole cards, and hand log
- Complete hand evaluator:
  - High Card
  - One Pair
  - Two Pair
  - Three of a Kind
  - Straight
  - Flush
  - Full House
  - Four of a Kind
  - Straight Flush
  - Royal Flush

## Project Structure

```text
src/
  ai.js             AI decision logic
  cards.js          Deck, card, shuffle, and display helpers
  evaluator.js      Complete poker hand evaluator
  gameState.js      Texas Hold'em state manager
  main.js           Browser UI controller
  styles.css        Game table UI styles
scripts/
  build.mjs         Static build script
  dev.mjs           Local static dev/preview server
tests/
  *.test.js         Node test runner coverage for core logic
```

## Install

Install Node.js first if your terminal does not recognize `npm`:

```bash
node --version
npm --version
```

If either command fails, install Node.js LTS from <https://nodejs.org/> and reopen your terminal. On Windows PowerShell, if `npm` is found but blocked by script policy, run:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Then install the project:

```bash
npm install
```

There are no runtime dependencies, so installation is intentionally small.

## Run

```bash
npm run dev
```

Then open the printed local URL, usually:

```text
http://localhost:5173
```

## Test

```bash
npm test
```

## Build

```bash
npm run build
```

The static output is written to `dist/`.

## Preview Build

```bash
npm run preview
```

## Publish to GitHub

If Git and GitHub CLI are installed and authenticated, run:

```bash
git init
git add .
git commit -m "Initial commit: Texas Hold'em poker game"
gh auth login
git remote add origin https://github.com/chengyaoxue64-lab/Texas-holdem-poker.git
git branch -M main
git push -u origin main
```

If you create the repository manually on GitHub first, use:

```bash
git remote add origin https://github.com/chengyaoxue64-lab/Texas-holdem-poker.git
git branch -M main
git push -u origin main
```

## Game Rules

Each hand starts with two private cards for you and two private cards for the AI. Community cards are revealed in stages: three cards on the flop, one on the turn, and one on the river.

On your turn you may check when there is no bet to call, bet chips into the pot, call an AI bet, fold, or move all in. If both players stay in through the river, the best five-card poker hand wins the pot. If one player folds, the other player immediately wins the pot.

The hand ranking order from weakest to strongest is:

1. High Card
2. One Pair
3. Two Pair
4. Three of a Kind
5. Straight
6. Flush
7. Full House
8. Four of a Kind
9. Straight Flush
10. Royal Flush
