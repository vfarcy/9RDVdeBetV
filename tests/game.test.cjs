const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

class Element {
  constructor() {
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.open = false;
    this.hidden = false;
    this.value = '400';
  }
  set innerHTML(value) { this.html = value; this.children = []; }
  get innerHTML() { return this.html; }
  appendChild(child) { this.children.push(child); }
  setAttribute() {}
  addEventListener() {}
  querySelector() { return null; }
  focus(options) { this.focused = true; this.focusOptions = options; }
  scrollIntoView(options) { this.scrollOptions = options; }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

function createApp() {
  const elements = new Map();
  const document = {
    getElementById(id) {
      if (!elements.has(id)) {
        const element = new Element();
        if (id === 'ai-difficulty') element.value = 'expert';
        elements.set(id, element);
      }
      return elements.get(id);
    },
    createElement() { return new Element(); },
    querySelector() { return null; }
  };
  class Worker {
    constructor() { this.messages = []; }
    postMessage(message) { this.messages.push(message); }
    terminate() { this.terminated = true; }
  }
  const math = Object.create(Math);
  let seed = 0x72656772;
  math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const window = { matchMedia: () => ({ matches: false }) };
  const context = vm.createContext({ document, window, Worker, URL, Intl, Math: math });
  const source = fs.readFileSync(path.join(root, 'app.js'), 'utf8')
    .replaceAll('export ', '')
    .replaceAll('import.meta.url', '"http://localhost/app.js"');
  vm.runInContext(source + `
    globalThis.api = {
      get game() { return game; },
      set game(value) { game = value; },
      get worker() { return aiWorker; },
      get hintWorker() { return hintWorker; },
      get gameId() { return gameId; },
      getElement: id => document.getElementById(id),
      getDocument: () => document,
      getWindow: () => window,
      startNewGame, evaluateCombo, canClaimStone, checkWinner, render, renderLetterFragment,
      playPlayerCard, claimByPlayer, finishPlayerTurn, handleAiMessage, requestHint
    };
  `, context);
  return context.api;
}

function createWorker(clock = { now: () => 0 }, random = Math.random) {
  const self = {};
  const math = Object.create(Math);
  math.random = random;
  const context = vm.createContext({ self, performance: clock, Math: math });
  vm.runInContext(fs.readFileSync(path.join(root, 'ai.worker.js'), 'utf8') +
    '\nglobalThis.evaluate = eval3; globalThis.choose = chooseMove; globalThis.explain = explainMove;', context);
  return { self, evaluate: context.evaluate, choose: context.choose, explain: context.explain };
}

function stone() {
  return { player: [], ai: [], owner: null, firstToThree: null };
}

function state() {
  return {
    deck: [], playerHand: [], aiHand: [],
    stones: Array.from({ length: 9 }, stone),
    turn: 'player', selectedCardIdx: null, awaitingEndTurn: false,
    winner: null, lastSimCount: 0
  };
}

function referenceScore(cards) {
  const values = cards.map(card => card % 9 + 1).sort((a, b) => a - b);
  const colors = cards.map(card => Math.floor(card / 9));
  const flush = new Set(colors).size === 1;
  const straight = new Set(values).size === 3 && values[2] - values[0] === 2;
  const rank = flush && straight ? 4 : new Set(values).size === 1 ? 3 :
    flush ? 2 : straight ? 1 : 0;
  return rank * 100 + values.reduce((sum, value) => sum + value, 0);
}

test('letter fragments render their emotion, intensity, and accessible description', () => {
  const api = createApp();
  const fragment = api.renderLetterFragment(0);
  assert.match(fragment, /class="letter-fragment"/);
  assert.match(fragment, /style="--fragment-color:#c85f7d"/);
  assert.match(fragment, /Tendresse/);
  assert.match(fragment, /class="fragment-intensity">1<\/strong>/);
  assert.match(fragment, /aria-label="Fragment de lettre : Tendresse, intensité 1"/);

  api.game.stones[0].player = [0];
  api.game.playerHand = [1];
  api.render();
  assert.match(api.getElement('board').children[0].innerHTML, /class="letter-fragment"/);
  assert.match(api.getElement('hand').children[0].className, /letter-fragment hand-fragment/);
  assert.match(api.getElement('board').children[0].innerHTML, /Un regard s’attarde/);
  api.game.stones[0].owner = 'player';
  api.render();
  assert.match(api.getElement('board').children[0].innerHTML, /B\. ose soutenir ce regard/);
  api.game.stones[0].owner = 'ai';
  api.game.stones[6].owner = 'player';
  api.render();
  assert.match(api.getElement('board').children[0].innerHTML, /V\. répond par un sourire qui reste/);
  assert.match(api.getElement('board').children[6].innerHTML, /ce qu’elle gardait en silence/);
});

test('selecting a fragment keeps pointer users in place and guides keyboard users to the board', () => {
  const api = createApp();
  const hand = api.getElement('hand');
  const playButton = new Element();
  hand.querySelector = selector =>
    hand.children.find(child => selector === `[data-hand-index="${child.dataset.handIndex}"]`);
  api.getDocument().querySelector = selector =>
    selector === '#board [data-play]' ? playButton : null;

  hand.children[0].onclick({ detail: 1 });
  assert.equal(api.game.selectedCardIdx, 0);
  assert.equal(hand.children[0].focused, true);
  assert.equal(hand.children[0].focusOptions.preventScroll, true);
  assert.equal(playButton.focused, undefined);

  hand.children[1].onclick({ detail: 0 });
  assert.equal(api.game.selectedCardIdx, 1);
  assert.equal(playButton.focused, true);
});

test('selected fragments show playable destinations and explain unavailable ones', () => {
  const api = createApp();
  const game = state();
  game.playerHand = [18];
  game.aiHand = [20];
  game.stones[1].owner = 'player';
  game.stones[2].owner = 'ai';
  game.stones[3].player = [0, 1, 2];
  game.stones[4].ai = [9, 10, 11];
  api.game = game;
  api.render();

  const board = api.getElement('board');
  assert.doesNotMatch(board.children[1].innerHTML, /Indisponible/);
  api.getElement('hand').children[0].onclick({ detail: 1 });
  assert.match(api.getElement('status').textContent, /sélectionné.*rendez-vous disponible/);
  assert.match(board.children[0].className, /\bplayable\b/);
  assert.match(board.children[0].innerHTML, /data-play="0"/);
  assert.match(board.children[1].innerHTML, /Indisponible : déjà scellé par B\.<\/span>/);
  assert.match(board.children[2].innerHTML, /Indisponible : déjà scellé par V\.<\/span>/);
  assert.match(board.children[3].innerHTML, /Indisponible : vos trois fragments sont déjà posés\.<\/span>/);
  assert.match(board.children[3].className, /\bunavailable\b/);
  assert.doesNotMatch(board.children[3].innerHTML, /data-play=/);
  assert.match(board.children[4].className, /\bplayable\b/);
  api.playPlayerCard(3);
  assert.equal(game.selectedCardIdx, 0);
  assert.deepEqual(game.playerHand, [18]);

  api.getElement('hand').children[0].onclick({ detail: 1 });
  assert.equal(game.selectedCardIdx, null);
  assert.doesNotMatch(board.children[1].innerHTML, /Indisponible/);
  assert.doesNotMatch(board.children[0].className, /\bplayable\b/);
  assert.match(api.getElement('status').textContent, /choisissez un fragment/);
});

test('destination guidance is hidden outside the player placement phase', () => {
  const api = createApp();
  const game = state();
  game.playerHand = [18];
  game.selectedCardIdx = 0;
  game.stones[0].owner = 'ai';
  api.game = game;
  for (const phase of ['ai', 'claim', 'finished']) {
    game.turn = phase === 'ai' ? 'ai' : 'player';
    game.awaitingEndTurn = phase === 'claim';
    game.winner = phase === 'finished' ? 'player' : null;
    api.render();
    const board = api.getElement('board');
    assert.doesNotMatch(board.children[0].innerHTML, /Indisponible/);
    assert.doesNotMatch(board.children[1].className, /\bplayable\b/);
  }
});

test('all distinct three-card combinations agree with the reference and the worker', () => {
  const { evaluateCombo } = createApp();
  const worker = createWorker();
  for (let a = 0; a < 54; a++) {
    for (let b = a + 1; b < 54; b++) {
      for (let c = b + 1; c < 54; c++) {
        const expected = referenceScore([a, b, c]);
        assert.equal(evaluateCombo([a, b, c]), expected);
        assert.equal(evaluateCombo([c, a, b]), expected);
        assert.equal(worker.evaluate(a, b, c), expected);
      }
    }
  }
});

test('early claims consider only cards on the board, not the claimant hand', () => {
  const api = createApp();
  const game = state();
  game.stones[0] = { player: [0, 1, 2], ai: [10, 11], owner: null, firstToThree: 'player' };
  game.playerHand = [12];
  assert.equal(api.canClaimStone(game.stones, 0, 'player', game.playerHand), false);
  game.stones[1].player.push(12);
  assert.equal(api.canClaimStone(game.stones, 0, 'player'), true);
});

test('completed equal formations belong to the side that finished first', () => {
  const api = createApp();
  const game = state();
  game.stones[0] = { player: [0, 1, 2], ai: [9, 10, 11], owner: null, firstToThree: 'ai' };
  assert.equal(api.canClaimStone(game.stones, 0, 'player'), false);
  assert.equal(api.canClaimStone(game.stones, 0, 'ai'), true);
  game.stones[0].firstToThree = 'player';
  assert.equal(api.canClaimStone(game.stones, 0, 'player'), true);
  assert.equal(api.canClaimStone(game.stones, 0, 'ai'), false);
});

test('player may claim only after placing, and draws after all optional claims', () => {
  const api = createApp();
  const game = state();
  game.stones[0] = { player: [6, 7, 8], ai: [], owner: null, firstToThree: 'player' };
  game.stones[1] = { player: [15, 16, 17], ai: [], owner: null, firstToThree: 'player' };
  game.playerHand = [18, 19];
  game.aiHand = [20];
  game.deck = [21, 22];
  game.selectedCardIdx = 0;
  api.game = game;

  api.render();
  assert.doesNotMatch(api.getElement('board').children[0].innerHTML, /data-claim=/);
  api.claimByPlayer(0);
  assert.equal(game.stones[0].owner, null);
  api.playPlayerCard(2);
  assert.equal(game.awaitingEndTurn, true);
  assert.match(api.getElement('board').children[0].innerHTML, /data-claim="0"/);
  assert.match(api.getElement('board').children[1].innerHTML, /data-claim="1"/);
  assert.deepEqual(game.playerHand, [19]);
  assert.deepEqual(game.deck, [21, 22]);
  assert.equal(api.worker.messages.length, 0);
  api.claimByPlayer(0);
  assert.doesNotMatch(api.getElement('board').children[0].innerHTML, /data-claim=/);
  assert.match(api.getElement('board').children[1].innerHTML, /data-claim="1"/);
  api.claimByPlayer(1);
  assert.equal(game.stones[0].owner, 'player');
  assert.equal(game.stones[1].owner, 'player');
  assert.deepEqual(game.deck, [21, 22]);
  api.finishPlayerTurn();
  assert.deepEqual(game.playerHand, [19, 22]);
  assert.deepEqual(game.deck, [21]);
  assert.equal(game.turn, 'ai');
  assert.equal(api.worker.messages.length, 1);
});

test('declining a claim draws and advances the turn', () => {
  const api = createApp();
  const game = state();
  game.stones[0] = { player: [6, 7, 8], ai: [], owner: null, firstToThree: 'player' };
  game.playerHand = [18];
  game.aiHand = [20];
  game.deck = [21];
  game.selectedCardIdx = 0;
  api.game = game;
  api.playPlayerCard(1);
  api.finishPlayerTurn();
  assert.equal(game.stones[0].owner, null);
  assert.deepEqual(game.playerHand, [21]);
  assert.equal(game.turn, 'ai');
});

test('a winning player claim ends the game before drawing', () => {
  const api = createApp();
  const game = state();
  game.stones[0] = { player: [6, 7, 8], ai: [], owner: null, firstToThree: 'player' };
  for (const index of [2, 3, 5, 7]) game.stones[index].owner = 'player';
  game.playerHand = [18];
  game.aiHand = [20];
  game.deck = [21];
  game.selectedCardIdx = 0;
  api.game = game;
  api.playPlayerCard(1);
  api.claimByPlayer(0);
  assert.equal(game.winner, 'player');
  assert.deepEqual(game.deck, [21]);
  assert.equal(api.worker.messages.length, 0);
  assert.match(api.getElement('result-narrative').textContent, /B\. rassemble assez de souvenirs/);
});

test('AI plays before claiming and a winning claim happens before its draw', () => {
  const api = createApp();
  const game = state();
  game.stones[0] = { player: [], ai: [6, 7, 8], owner: null, firstToThree: 'ai' };
  for (const index of [2, 3, 5, 7]) game.stones[index].owner = 'ai';
  game.turn = 'ai';
  game.playerHand = [19];
  game.aiHand = [18];
  game.deck = [20];
  api.game = game;
  api.handleAiMessage({ data: {
    type: 'MOVE', gameId: api.gameId, stoneIdx: 1, cardId: 18, simCount: 1
  } });
  assert.deepEqual(game.stones[1].ai, [18]);
  assert.equal(game.stones[0].owner, 'ai');
  assert.equal(game.winner, 'ai');
  assert.deepEqual(game.deck, [20]);
  assert.match(api.getElement('result-narrative').textContent, /V\. rassemble assez de souvenirs/);
});

test('a player with no legal move passes without drawing', () => {
  const api = createApp();
  const game = state();
  game.stones[0] = { player: [0, 1, 2], ai: [9], owner: null, firstToThree: 'player' };
  const owners = ['player', 'player', 'ai', 'ai', 'player', 'player', 'ai', 'ai'];
  for (let i = 1; i < 9; i++) game.stones[i].owner = owners[i - 1];
  game.turn = 'ai';
  game.playerHand = [18];
  game.aiHand = [10, 11];
  api.game = game;
  api.handleAiMessage({ data: {
    type: 'MOVE', gameId: api.gameId, stoneIdx: 0, cardId: 10, simCount: 1
  } });
  assert.equal(game.turn, 'ai');
  assert.deepEqual(game.playerHand, [18]);
  assert.deepEqual(game.aiHand, [11]);
  assert.equal(api.worker.messages.length, 1);
});

test('worker simulations return a legal move without claiming before playing', () => {
  let time = 0;
  const worker = createWorker({ now: () => time++ });
  const stones = Array.from({ length: 9 }, stone);
  stones[0] = { player: [], ai: [6, 7, 8], owner: null, firstToThree: 'ai' };
  let result;
  worker.self.postMessage = message => { result = message; };
  worker.self.onmessage({ data: {
    type: 'THINK', gameId: 7, aiHand: [9, 10], stones,
    deckCount: 40, playerHandSize: 6, timeBudgetMs: 20
  } });
  assert.equal(result.gameId, 7);
  assert.ok(result.simCount > 0);
  assert.ok([9, 10].includes(result.cardId));
  assert.notEqual(result.stoneIdx, 0);
  assert.match(result.reason, /Ouvre un nouveau rendez-vous/);
  assert.equal(result.claimsBefore, undefined);
  assert.equal(stones[0].owner, null);
});

test('move explanations identify completed formations, threats, and setup', () => {
  const worker = createWorker();
  const formations = [
    { cards: [6, 7], cardId: 8, name: 'Déclaration en harmonie' },
    { cards: [0, 9], cardId: 18, name: 'Trois cœurs à l’unisson' },
    { cards: [0, 1], cardId: 3, name: 'Un même sentiment' },
    { cards: [0, 10], cardId: 20, name: 'Élan grandissant' },
    { cards: [0, 10], cardId: 21, name: 'Paroles sincères' }
  ];
  for (const { cards, cardId, name } of formations) {
    const stones = Array.from({ length: 9 }, stone);
    stones[0].ai = cards;
    assert.ok(worker.explain(cardId, 0, stones).includes(name));
  }

  const stones = Array.from({ length: 9 }, stone);
  stones[1].player = [0, 1];
  assert.match(worker.explain(18, 1, stones), /Conteste un rendez-vous où V\. a déjà posé deux fragments/);

  stones[2].ai = [0];
  assert.match(worker.explain(1, 2, stones), /Amorce une combinaison dans la même émotion/);
  assert.match(worker.explain(18, 2, stones), /Prépare un trio d’intensités identiques/);
});

test('difficulty levels select from the intended ranked candidate sets', () => {
  const worker = createWorker(undefined, () => 0.99);
  const moves = Array.from({ length: 8 }, (_, cardId) => ({ cardId, visits: 1 }));
  assert.equal(worker.choose(moves, 'expert').cardId, 0);
  assert.equal(worker.choose(moves, 'intermediate').cardId, 4);
  assert.equal(worker.choose(moves, 'beginner').cardId, 7);
  assert.throws(() => worker.choose(moves, 'unknown'), /Unknown difficulty/);
});

test('difficulty and thinking time are passed independently to the AI', () => {
  const api = createApp();
  const game = state();
  game.playerHand = [18];
  game.aiHand = [20];
  game.selectedCardIdx = 0;
  api.game = game;
  api.getElement('ai-difficulty').value = 'intermediate';
  api.getElement('ai-time').value = '1800';
  api.playPlayerCard(0);
  assert.equal(api.worker.messages[0].difficulty, 'intermediate');
  assert.equal(api.worker.messages[0].timeBudgetMs, 1800);
});

test('hint uses only player-visible information and suggests without playing', () => {
  const api = createApp();
  const game = state();
  game.playerHand = [18, 19];
  game.aiHand = [30, 31, 32];
  game.deck = [45, 46];
  game.stones[0] = { player: [0], ai: [9, 10], owner: null, firstToThree: null };
  game.stones[2] = { player: [6, 7, 8], ai: [], owner: 'player', firstToThree: 'player' };
  api.game = game;
  api.getElement('ai-time').value = '900';
  api.getWindow().matchMedia = query => ({ matches: query === '(max-width: 900px)' });
  api.requestHint();
  const worker = api.hintWorker;
  const message = worker.messages[0];
  assert.deepEqual(Array.from(message.aiHand), [18, 19]);
  assert.equal(message.playerHandSize, 3);
  assert.equal(message.deckCount, 2);
  assert.equal(message.timeBudgetMs, 900);
  assert.equal(message.difficulty, 'expert');
  assert.deepEqual(Array.from(message.stones[0].ai), [0]);
  assert.deepEqual(Array.from(message.stones[0].player), [9, 10]);
  assert.equal(message.stones[2].owner, 'ai');
  assert.equal(message.stones[2].firstToThree, 'ai');
  assert.equal(api.getElement('btn-hint').disabled, true);
  worker.onmessage({ data: {
    type: 'MOVE', gameId: api.gameId, cardId: 19, stoneIdx: 0,
    reason: 'Amorce une suite d’intensités consécutives.'
  } });
  assert.equal(worker.terminated, true);
  assert.equal(api.hintWorker, null);
  assert.equal(game.selectedCardIdx, 1);
  assert.equal(game.suggestedStoneIdx, 0);
  assert.match(api.getElement('board').children[0].className, /\bplayable\b.*\bsuggested\b/);
  assert.match(api.getElement('board').children[2].innerHTML, /Indisponible : déjà scellé par B\./);
  assert.deepEqual(game.playerHand, [18, 19]);
  assert.deepEqual(game.stones[0].player, [0]);
  assert.match(api.getElement('status').textContent, /Conseil.*rendez-vous 1.*Amorce une suite d’intensités consécutives/);
  assert.equal(api.getElement('status').scrollOptions.block, 'start');
});

test('hint is cancelled on a move or a new game and stale results are ignored', () => {
  const api = createApp();
  const game = state();
  game.playerHand = [18];
  game.aiHand = [30];
  game.selectedCardIdx = 0;
  api.game = game;
  api.requestHint();
  const previous = api.hintWorker;
  api.playPlayerCard(0);
  assert.equal(previous.terminated, true);
  previous.onmessage({ data: { type: 'MOVE', gameId: api.gameId, cardId: 18, stoneIdx: 1 } });
  assert.equal(game.suggestedStoneIdx, null);
  assert.equal(game.turn, 'ai');

  api.startNewGame();
  api.requestHint();
  const oldGameWorker = api.hintWorker;
  const oldGameId = api.gameId;
  const oldCard = api.game.playerHand[0];
  api.startNewGame();
  assert.equal(oldGameWorker.terminated, true);
  oldGameWorker.onmessage({ data: { type: 'MOVE', gameId: oldGameId, cardId: oldCard, stoneIdx: 0 } });
  assert.equal(api.game.suggestedStoneIdx, null);
  assert.equal(api.game.selectedCardIdx, null);
});

test('a desktop hint does not scroll the page', () => {
  const api = createApp();
  api.requestHint();
  api.hintWorker.onmessage({ data: {
    type: 'MOVE', gameId: api.gameId, cardId: api.game.playerHand[0], stoneIdx: 0,
    reason: 'Ouvre un nouveau rendez-vous.'
  } });
  assert.equal(api.getElement('status').scrollOptions, undefined);
});

test('a failed hint reports the error without ending the game', () => {
  const api = createApp();
  api.requestHint();
  const worker = api.hintWorker;
  worker.onerror();
  assert.equal(worker.terminated, true);
  assert.equal(api.hintWorker, null);
  assert.equal(api.game.winner, null);
  assert.match(api.getElement('status').textContent, /n'a pas pu être calculé/);
  assert.equal(api.getElement('btn-hint').disabled, false);
});

test('AI worker errors interrupt the game without declaring a draw', () => {
  for (const event of ['onerror', 'onmessageerror']) {
    const api = createApp();
    const game = api.game;
    game.selectedCardIdx = 0;
    api.playPlayerCard(0);
    const worker = api.worker;
    const cardId = game.aiHand[0];
    const before = JSON.stringify(game.stones);
    worker[event]();
    assert.equal(worker.terminated, true);
    assert.equal(game.winner, 'interrupted');
    assert.equal(api.getElement('result-title').textContent, 'Partie interrompue');
    assert.match(api.getElement('result-reason').textContent, /erreur/);
    assert.equal(api.getElement('result-dialog').open, true);
    assert.match(api.getElement('result-narrative').textContent, /Le dernier mot manque encore/);
    api.handleAiMessage({ data: {
      type: 'MOVE', gameId: api.gameId, cardId, stoneIdx: 1, simCount: 1
    } });
    assert.equal(JSON.stringify(game.stones), before);
    api.startNewGame();
    assert.equal(api.game.winner, null);
    assert.equal(api.getElement('result-dialog').open, false);
  }
});

test('AI worker failure cancels a pending hint', () => {
  const api = createApp();
  api.requestHint();
  const hint = api.hintWorker;
  api.worker.onerror();
  assert.equal(hint.terminated, true);
  assert.equal(api.hintWorker, null);
  assert.equal(api.getElement('btn-hint').disabled, true);
});

test('a game with no legal moves still ends in a draw', () => {
  const api = createApp();
  const game = state();
  game.turn = 'ai';
  game.aiHand = [18];
  api.game = game;
  api.handleAiMessage({ data: {
    type: 'MOVE', gameId: api.gameId, cardId: 18, stoneIdx: 0, simCount: 1
  } });
  assert.equal(game.winner, 'draw');
  assert.equal(api.getElement('result-title').textContent, 'Deux histoires encore ouvertes');
  assert.match(api.getElement('result-narrative').textContent, /Aucune lettre ne se referme/);
});

test('complete games preserve cards and terminate with legal worker moves', () => {
  const api = createApp();
  const worker = createWorker();
  for (let round = 0; round < 4; round++) {
    api.startNewGame();
    let actions = 0;
    while (!api.game.winner && actions++ < 120) {
      const game = api.game;
      if (game.turn === 'player') {
        if (game.awaitingEndTurn) {
          for (let i = 0; i < 9 && !game.winner; i++) api.claimByPlayer(i);
          if (!game.winner) api.finishPlayerTurn();
        } else {
          const index = game.stones.findIndex(s => !s.owner && s.player.length < 3);
          assert.notEqual(index, -1);
          game.selectedCardIdx = 0;
          api.playPlayerCard(index);
        }
      } else {
        const message = api.worker.messages.shift();
        assert.ok(message, 'AI must receive a request');
        worker.self.postMessage = move => {
          assert.ok(game.aiHand.includes(move.cardId));
          assert.equal(game.stones[move.stoneIdx].owner, null);
          assert.ok(game.stones[move.stoneIdx].ai.length < 3);
          api.handleAiMessage({ data: move });
        };
        worker.self.onmessage({ data: { ...message, timeBudgetMs: 0 } });
      }
      const cards = [...game.deck, ...game.playerHand, ...game.aiHand,
        ...game.stones.flatMap(s => [...s.player, ...s.ai])];
      assert.equal(cards.length, 54);
      assert.equal(new Set(cards).size, 54);
      assert.ok(game.stones.every(s => s.player.length <= 3 && s.ai.length <= 3));
    }
    assert.ok(api.game.winner, `game ${round + 1} did not terminate`);
    if (api.game.winner !== 'draw') assert.equal(api.checkWinner(api.game.stones), api.game.winner);
  }
});
