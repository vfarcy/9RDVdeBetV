// --- CONSTANTES & UTILITAIRES ---
const COLORS = [
  { name: 'Tendresse', symbol: '♡', hex: '#c85f7d' },
  { name: 'Confiance', symbol: '✧', hex: '#6f86a9' },
  { name: 'Complicité', symbol: '☘', hex: '#729267' },
  { name: 'Admiration', symbol: '✦', hex: '#c49a3d' },
  { name: 'Passion', symbol: '♥', hex: '#8f2747' },
  { name: 'Promesse', symbol: '∞', hex: '#a069a5' }
];

const RENDEZVOUS = [
  {
    name: 'Premier regard',
    story: 'Un regard s’attarde, et le bruit du monde baisse.',
    playerEnding: 'B. ose soutenir ce regard.',
    aiEnding: 'V. répond par un sourire qui reste.'
  },
  {
    name: 'Lettre secrète',
    story: 'Une lettre pliée attend des mots assez courageux.',
    playerEnding: 'B. signe la lettre d’une promesse.',
    aiEnding: 'V. glisse sa réponse entre les lignes.'
  },
  {
    name: 'Jardin d’hiver',
    story: 'Dans le jardin d’hiver, le silence tient chaud.',
    playerEnding: 'B. choisit de rester encore un instant.',
    aiEnding: 'V. rapproche deux chaises du même feu.'
  },
  {
    name: 'Café de minuit',
    story: 'Le café refroidit, mais la nuit peut attendre.',
    playerEnding: 'B. prolonge la soirée d’une confidence.',
    aiEnding: 'V. commande un dernier café, pour rester.'
  },
  {
    name: 'Promenade à deux',
    story: 'Vos pas cherchent peu à peu le même rythme.',
    playerEnding: 'B. ralentit pour marcher aux côtés de V.',
    aiEnding: 'V. accorde son pas à celui de B.'
  },
  {
    name: 'Bal masqué',
    story: 'Sous les masques, vos voix se reconnaissent.',
    playerEnding: 'B. reconnaît V. à son rire.',
    aiEnding: 'V. reconnaît B. à sa façon de sourire.'
  },
  {
    name: 'Clair de lune',
    story: 'La lune éclaire les mots laissés en suspens.',
    playerEnding: 'B. ose dire ce qu’elle gardait en silence.',
    aiEnding: 'V. répond sans détourner le regard.'
  },
  {
    name: 'Main dans la main',
    story: 'Vos mains se frôlent, puis cessent de s’éviter.',
    playerEnding: 'B. tend la main et la laisse offerte.',
    aiEnding: 'V. répond à ce geste, sans un mot.'
  },
  {
    name: 'Retrouvailles',
    story: 'Après l’absence, une voix suffit à vous retrouver.',
    playerEnding: 'B. reprend le fil de la lettre.',
    aiEnding: 'V. retrouve une place familière dans cette voix.'
  }
];

// Encodage carte : entier 0..53 (color = Math.floor(id / 9), value = (id % 9) + 1)
export const cardColor = (id) => Math.floor(id / 9);
export const cardValue = (id) => (id % 9) + 1;

/**
 * Évalue une combinaison complète de 3 cartes.
 * Retourne un score strictement comparable : plus élevé = plus fort.
 * Catégories :
 * 4 = Suite couleur (400 + somme)
 * 3 = Brelan (300 + somme)
 * 2 = Couleur (200 + somme)
 * 1 = Suite (100 + somme)
 * 0 = Somme simple (0 + somme)
 */
export function evaluateCombo(cards) {
  const c0 = cardColor(cards[0]), c1 = cardColor(cards[1]), c2 = cardColor(cards[2]);
  const v = [cardValue(cards[0]), cardValue(cards[1]), cardValue(cards[2])].sort((a, b) => a - b);
  const sum = v[0] + v[1] + v[2];
  const isFlush = (c0 === c1 && c1 === c2);
  const isStraight = (v[0] + 1 === v[1] && v[1] + 1 === v[2]);

  if (isFlush && isStraight) return 400 + sum;
  if (v[0] === v[1] && v[1] === v[2]) return 300 + sum;
  if (isFlush) return 200 + sum;
  if (isStraight) return 100 + sum;
  return sum;
}

/**
 * Vérifie si `side` ('player' ou 'ai') peut sceller mathématiquement le rendez-vous `stoneIdx`.
 * Règle du jeu : un camp peut sceller un rendez-vous s'il a posé 3 émotions ET que
 * l'adversaire ne peut en aucun cas former une combinaison strictement supérieure
 * (ou égale si le défenseur a posé sa 3e carte en second, selon la règle du premier arrivé).
 */
export function canClaimStone(stones, stoneIdx, side) {
  const stone = stones[stoneIdx];
  if (stone.owner !== null) return false;
  const myCards = stone[side];
  const oppSide = side === 'player' ? 'ai' : 'player';
  const oppCards = stone[oppSide];

  if (myCards.length < 3) return false;
  const myScore = evaluateCombo(myCards);

  // Si l'adversaire a déjà 3 cartes, comparaison directe
  if (oppCards.length === 3) {
    const oppScore = evaluateCombo(oppCards);
    return myScore > oppScore || (myScore === oppScore && stone.firstToThree === side);
  }

  // Lister toutes les émotions visibles sur les 9 rendez-vous.
  const visible = new Uint8Array(54);
  for (let i = 0; i < 9; i++) {
    for (const c of stones[i].player) visible[c] = 1;
    for (const c of stones[i].ai) visible[c] = 1;
  }
  const unknownPool = [];
  for (let id = 0; id < 54; id++) {
    if (!visible[id]) unknownPool.push(id);
  }

  // Tester toutes les complétions possibles pour l'adversaire avec les cartes non jouées
  const needed = 3 - oppCards.length;
  if (needed === 1) {
    for (let i = 0; i < unknownPool.length; i++) {
      if (evaluateCombo([oppCards[0], oppCards[1], unknownPool[i]]) > myScore) return false;
    }
    return true;
  }
  if (needed === 2) {
    for (let i = 0; i < unknownPool.length; i++) {
      for (let j = i + 1; j < unknownPool.length; j++) {
        if (evaluateCombo([oppCards[0], unknownPool[i], unknownPool[j]]) > myScore) return false;
      }
    }
    return true;
  }
  if (needed === 3) {
    // Optimisation : vérifier seulement la meilleure combinaison possible dans unknownPool
    for (let i = 0; i < unknownPool.length; i++) {
      for (let j = i + 1; j < unknownPool.length; j++) {
        for (let k = j + 1; k < unknownPool.length; k++) {
          if (evaluateCombo([unknownPool[i], unknownPool[j], unknownPool[k]]) > myScore) return false;
        }
      }
    }
    return true;
  }
  return false;
}

export function checkWinner(stones) {
  let playerCount = 0;
  let aiCount = 0;
  for (let i = 0; i < 9; i++) {
    if (stones[i].owner === 'player') playerCount++;
    if (stones[i].owner === 'ai') aiCount++;
    if (i <= 6) {
      if (stones[i].owner === 'player' && stones[i+1].owner === 'player' && stones[i+2].owner === 'player') return 'player';
      if (stones[i].owner === 'ai' && stones[i+1].owner === 'ai' && stones[i+2].owner === 'ai') return 'ai';
    }
  }
  if (playerCount >= 5) return 'player';
  if (aiCount >= 5) return 'ai';
  return null;
}

// --- ÉTAT DU JEU ---
let aiWorker = null;
let hintWorker = null;
let gameId = 0;
let game = null;

function createGameWorker() {
  const workerUrl = new URL('ai.worker.js', import.meta.url);
  if (window.BUILD_INFO) workerUrl.searchParams.set('v', window.BUILD_INFO.build);
  return new Worker(workerUrl, { type: 'module' });
}

function cancelHint() {
  if (hintWorker) hintWorker.terminate();
  hintWorker = null;
  if (game) game.suggestedStoneIdx = null;
}

function startNewGame() {
  gameId++;
  if (aiWorker) aiWorker.terminate();
  cancelHint();
  const resultDialog = document.getElementById('result-dialog');
  if (resultDialog.open) resultDialog.close();

  aiWorker = createGameWorker();
  aiWorker.onmessage = handleAiMessage;
  aiWorker.onerror = handleAiError;
  aiWorker.onmessageerror = handleAiError;

  const deck = Array.from({ length: 54 }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  game = {
    deck,
    playerHand: deck.splice(0, 6).sort((a, b) => a - b),
    aiHand: deck.splice(0, 6), // Connue uniquement du moteur/arbitre, jamais envoyée comme triche à l'IA
    stones: Array.from({ length: 9 }, () => ({
      player: [],
      ai: [],
      owner: null,
      firstToThree: null
    })),
    turn: 'player',
    selectedCardIdx: null,
    suggestedStoneIdx: null,
    awaitingEndTurn: false,
    winner: null,
    lastSimCount: 0
  };

  setStatus("À vous, B. : choisissez un fragment de lettre pour écrire le prochain souvenir.");
  render();
}

function setStatus(msg) {
  document.getElementById('status').textContent = msg;
}

function renderFragmentContent(id) {
  const col = COLORS[cardColor(id)];
  const val = cardValue(id);
  return `<span class="fragment-mark" aria-hidden="true">${col.symbol}</span><span class="fragment-family">${col.name}</span><strong class="fragment-intensity">${val}</strong>`;
}

function renderLetterFragment(id) {
  const col = COLORS[cardColor(id)];
  const val = cardValue(id);
  return `<div class="letter-fragment" title="${col.name} ${val}" aria-label="Fragment de lettre : ${col.name}, intensité ${val}" style="--fragment-color:${col.hex}">${renderFragmentContent(id)}</div>`;
}

function render() {
  document.getElementById('deck-info').textContent =
    `Fragments dans la réserve : ${game.deck.length} | Réflexion de V. : ${game.lastSimCount.toLocaleString()} hypothèses`;

  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  const choosingDestination = !game.winner && game.turn === 'player' &&
    !game.awaitingEndTurn && game.selectedCardIdx !== null;

  game.stones.forEach((stone, idx) => {
    const div = document.createElement('div');
    const isPlayable = choosingDestination && !stone.owner && stone.player.length < 3;
    const unavailableReason = !choosingDestination || isPlayable ? '' : stone.owner
      ? `déjà scellé par ${stone.owner === 'player' ? 'B.' : 'V.'}`
      : 'vos trois fragments sont déjà posés.';
    const suggested = isPlayable && game.suggestedStoneIdx === idx;
    div.className = `stone ${stone.owner ? 'won-' + stone.owner : ''} ${isPlayable ? 'playable' : ''} ${unavailableReason ? 'unavailable' : ''} ${suggested ? 'suggested' : ''}`;

    const claimable = !game.winner && game.turn === 'player' && game.awaitingEndTurn &&
      canClaimStone(game.stones, idx, 'player');

    div.innerHTML = `
      <div class="slot ai-slot">
        <span class="slot-label">V. · en haut</span>
        ${stone.ai.map(renderLetterFragment).join('')}
      </div>
      <div class="stone-center">
        <strong>Rendez-vous ${idx + 1}</strong>
        <span class="rendezvous-name">${RENDEZVOUS[idx].name}</span>
        <span class="rendezvous-story">${RENDEZVOUS[idx].story}</span>
        ${stone.owner ? `<span class="rendezvous-ending">${stone.owner === 'player' ? RENDEZVOUS[idx].playerEnding : RENDEZVOUS[idx].aiEnding}</span>` : ''}
        ${stone.owner ? (stone.owner === 'player' ? '💕 B.' : '💌 V.') : '♡ À écrire'}
        ${suggested ? '<span class="hint-label">Conseillé</span>' : ''}
        ${isPlayable ? `<button type="button" class="play-card-btn" data-play="${idx}" aria-label="Déposer le fragment sélectionné au rendez-vous ${idx + 1} : ${RENDEZVOUS[idx].name}">Déposer ici</button>` : ''}
        ${unavailableReason ? `<span class="availability-label">Indisponible : ${unavailableReason}</span>` : ''}
        ${claimable ? `<button class="claim-btn" data-claim="${idx}">Sceller ce souvenir</button>` : ''}
      </div>
      <div class="slot player-slot">
        <span class="slot-label">B. · en bas</span>
        ${stone.player.map(renderLetterFragment).join('')}
      </div>
    `;

    div.onclick = (e) => {
      const claimButton = e.target.closest('[data-claim]');
      if (claimButton) {
        e.stopPropagation();
        claimByPlayer(Number(claimButton.dataset.claim));
        return;
      }
      const playButton = e.target.closest('[data-play]');
      if (playButton) {
        e.stopPropagation();
        playPlayerCard(Number(playButton.dataset.play));
        return;
      }
      playPlayerCard(idx);
    };
    boardEl.appendChild(div);
  });

  const handEl = document.getElementById('hand');
  const finishTurnBtn = document.getElementById('btn-finish-turn');
  const hintBtn = document.getElementById('btn-hint');
  finishTurnBtn.hidden = !game.awaitingEndTurn || Boolean(game.winner);
  hintBtn.disabled = Boolean(hintWorker) || Boolean(game.winner) ||
    game.turn !== 'player' || game.awaitingEndTurn || !canSidePlay('player');
  hintBtn.textContent = hintWorker ? 'Recherche…' : 'Conseil';
  handEl.innerHTML = '';
  game.playerHand.forEach((cardId, idx) => {
    const button = document.createElement('button');
    const selected = game.selectedCardIdx === idx;
    button.type = 'button';
    button.className = `letter-fragment hand-fragment ${selected ? 'selected' : ''}`;
    button.style.cssText = `--fragment-color:${COLORS[cardColor(cardId)].hex}`;
    button.innerHTML = renderFragmentContent(cardId);
    button.title = `${COLORS[cardColor(cardId)].name} — intensité ${cardValue(cardId)}`;
    button.setAttribute('aria-label', `Fragment de lettre : ${COLORS[cardColor(cardId)].name}, intensité ${cardValue(cardId)}`);
    button.setAttribute('aria-pressed', String(selected));
    button.dataset.handIndex = idx;
    button.onclick = (event) => {
      if (game.winner || game.turn !== 'player' || game.awaitingEndTurn) return;
      if (hintWorker || game.suggestedStoneIdx !== null) {
        cancelHint();
      }
      game.selectedCardIdx = (game.selectedCardIdx === idx) ? null : idx;
      const cardSelected = game.selectedCardIdx !== null;
      setStatus(cardSelected
        ? `Fragment ${COLORS[cardColor(cardId)].name} ${cardValue(cardId)} sélectionné : déposez-le sur un rendez-vous disponible.`
        : "À vous, B. : choisissez un fragment de lettre pour écrire le prochain souvenir.");
      render();
      if (cardSelected && event.detail === 0) {
        document.querySelector('#board [data-play]')?.focus();
      } else {
        handEl.querySelector(`[data-hand-index="${idx}"]`)?.focus({ preventScroll: true });
      }
    };
    handEl.appendChild(button);
  });
}

function claimByPlayer(stoneIdx) {
  if (game.winner || game.turn !== 'player' || !game.awaitingEndTurn ||
      !canClaimStone(game.stones, stoneIdx, 'player')) return;
  game.stones[stoneIdx].owner = 'player';
  const w = checkWinner(game.stones);
  if (w) {
    game.winner = w;
    setStatus("💕 B. a écrit le dernier chapitre de cette histoire !");
    render();
    showEndDialog(w);
    return;
  }
  render();
}

function playPlayerCard(stoneIdx) {
  if (game.winner || game.turn !== 'player' || game.awaitingEndTurn || game.selectedCardIdx === null) return;
  const stone = game.stones[stoneIdx];
  if (stone.owner || stone.player.length >= 3) return;
  cancelHint();

  const [cardId] = game.playerHand.splice(game.selectedCardIdx, 1);
  stone.player.push(cardId);
  if (stone.player.length === 3 && stone.firstToThree === null) {
    stone.firstToThree = 'player';
  }
  game.selectedCardIdx = null;

  if (game.stones.some((s, idx) =>
    !s.owner && canClaimStone(game.stones, idx, 'player')
  )) {
    game.awaitingEndTurn = true;
    setStatus("Scellez les rendez-vous de votre choix, puis piochez pour laisser V. répondre.");
    render();
    return;
  }

  finishPlayerTurn();
}

function finishPlayerTurn() {
  if (game.winner || game.turn !== 'player') return;
  game.awaitingEndTurn = false;
  if (game.deck.length > 0) {
    game.playerHand.push(game.deck.pop());
    game.playerHand.sort((a, b) => a - b);
  }
  continueAfterPlayerMove();
}

function continueAfterPlayerMove() {
  game.selectedCardIdx = null;

  if (!canSidePlay('ai')) {
    if (canSidePlay('player')) {
      game.turn = 'player';
      setStatus("V. ne peut pas jouer : c'est encore votre tour, B.");
      render();
    } else {
      finalizeGame();
    }
    return;
  }

  game.turn = 'ai';
  setStatus("💭 V. choisit un fragment pour sa lettre…");
  render();

  const timeBudgetMs = Number(document.getElementById('ai-time').value);
  aiWorker.postMessage({
    type: 'THINK',
    gameId,
    aiHand: [...game.aiHand],
    playerHandSize: game.playerHand.length,
    stones: JSON.parse(JSON.stringify(game.stones)),
    deckCount: game.deck.length,
    timeBudgetMs,
    difficulty: document.getElementById('ai-difficulty').value
  });
}

function requestHint() {
  if (hintWorker || game.winner || game.turn !== 'player' ||
      game.awaitingEndTurn || !canSidePlay('player')) return;
  cancelHint();
  const worker = createGameWorker();
  hintWorker = worker;
  const swapSide = side => side === 'player' ? 'ai' : side === 'ai' ? 'player' : null;
  const stones = game.stones.map(stone => ({
    player: [...stone.ai],
    ai: [...stone.player],
    owner: swapSide(stone.owner),
    firstToThree: swapSide(stone.firstToThree)
  }));
  worker.onmessage = event => {
    if (hintWorker !== worker) return;
    const { type, gameId: resultGameId, cardId, stoneIdx, reason } = event.data;
    const cardIdx = game.playerHand.indexOf(cardId);
    const stone = game.stones[stoneIdx];
    if (type !== 'MOVE' || resultGameId !== gameId || game.winner ||
        game.turn !== 'player' || game.awaitingEndTurn ||
        cardIdx === -1 || !stone || stone.owner !== null || stone.player.length >= 3 ||
        typeof reason !== 'string' || reason.length === 0) {
      handleHintError(worker);
      return;
    }
    cancelHint();
    game.selectedCardIdx = cardIdx;
    game.suggestedStoneIdx = stoneIdx;
    setStatus(
      `Conseil : fragment ${COLORS[cardColor(cardId)].name} ${cardValue(cardId)} au rendez-vous ${stoneIdx + 1} — ${RENDEZVOUS[stoneIdx].name}. ${reason}`
    );
    render();
    if (window.matchMedia('(max-width: 900px)').matches) {
      document.getElementById('status').scrollIntoView({ block: 'start' });
    }
  };
  worker.onerror = () => handleHintError(worker);
  worker.onmessageerror = () => handleHintError(worker);
  setStatus("Recherche d'un conseil pour B.…");
  render();
  worker.postMessage({
    type: 'THINK',
    gameId,
    aiHand: [...game.playerHand],
    playerHandSize: game.aiHand.length,
    stones,
    deckCount: game.deck.length,
    timeBudgetMs: Number(document.getElementById('ai-time').value),
    difficulty: 'expert'
  });
}

function handleHintError(worker) {
  if (hintWorker !== worker) return;
  cancelHint();
  setStatus("Le conseil n'a pas pu être calculé. Vous pouvez continuer à jouer.");
  render();
}

function handleAiMessage(e) {
  if (!game.winner && e.data.type === 'MOVE' && e.data.gameId === gameId) {
    const { stoneIdx, cardId, simCount } = e.data;
    game.lastSimCount = simCount;

    if (cardId !== null && stoneIdx !== null) {
      const handPos = game.aiHand.indexOf(cardId);
      if (handPos !== -1) game.aiHand.splice(handPos, 1);
      const stone = game.stones[stoneIdx];
      stone.ai.push(cardId);
      if (stone.ai.length === 3 && stone.firstToThree === null) {
        stone.firstToThree = 'ai';
      }
      for (let idx = 0; idx < game.stones.length; idx++) {
        if (canClaimStone(game.stones, idx, 'ai')) {
          game.stones[idx].owner = 'ai';
          if (checkAndHandleEnd()) return;
        }
      }
      if (game.deck.length > 0) {
        game.aiHand.push(game.deck.pop());
      }
    }

    // Vérifier si le joueur humain peut jouer
    const canPlayerPlay = game.playerHand.length > 0 && game.stones.some(s => !s.owner && s.player.length < 3);
    if (!canPlayerPlay) {
      if (canSidePlay('ai')) {
        continueAiTurn();
      } else {
        finalizeGame();
      }
      return;
    }

    game.turn = 'player';
    setStatus("À vous, B. : choisissez un fragment de lettre pour écrire la suite.");
    render();
  }
}

function handleAiError() {
  if (!game || game.winner) return;
  aiWorker.terminate();
  cancelHint();
  game.winner = 'interrupted';
  game.awaitingEndTurn = false;
  setStatus("V. n'a pas pu vous répondre. Vous pouvez commencer une nouvelle histoire.");
  render();
  showEndDialog('interrupted');
}

function continueAiTurn() {
  continueAfterPlayerMove();
}

function canSidePlay(side) {
  const hand = side === 'player' ? game.playerHand : game.aiHand;
  return hand.length > 0 && game.stones.some(s =>
    !s.owner && s[side].length < 3
  );
}

function checkAndHandleEnd() {
  const w = checkWinner(game.stones);
  if (w) {
    game.winner = w;
    setStatus(w === 'player'
      ? "💕 B. a écrit le dernier chapitre de cette histoire."
      : "💌 V. a écrit le dernier chapitre de cette histoire.");
    render();
    showEndDialog(w);
    return true;
  }
  return false;
}

function finalizeGame() {
  game.winner = 'draw';
  setStatus("Les rendez-vous sont terminés, mais aucun récit n'a réuni cinq souvenirs ou trois voisins. Les deux histoires restent ouvertes.");
  render();
  showEndDialog('draw');
}

function victoryReason(side) {
  const owners = game.stones.map(stone => stone.owner);
  for (let i = 0; i <= owners.length - 3; i++) {
    if (owners[i] === side && owners[i + 1] === side && owners[i + 2] === side) {
      return `${side === 'player' ? 'B.' : 'V.'} conclut son histoire avec trois souvenirs voisins (${i + 1} à ${i + 3}).`;
    }
  }
  const count = owners.filter(owner => owner === side).length;
  return `${side === 'player' ? 'B.' : 'V.'} conclut son histoire après avoir scellé ${count} rendez-vous.`;
}

function showEndDialog(result) {
  const dialog = document.getElementById('result-dialog');
  const hero = document.getElementById('result-hero');
  const playerScore = game.stones.filter(stone => stone.owner === 'player').length;
  const aiScore = game.stones.filter(stone => stone.owner === 'ai').length;

  hero.className = `result-hero ${result === 'ai' ? 'ai-win' : result === 'draw' || result === 'interrupted' ? 'draw' : ''}`;
  document.getElementById('result-player-score').textContent = playerScore;
  document.getElementById('result-ai-score').textContent = aiScore;

  if (result === 'player') {
    document.getElementById('result-symbol').textContent = '💕';
    document.getElementById('result-title').textContent = 'B. a écrit le dernier chapitre';
    document.getElementById('result-subtitle').textContent = 'Vos émotions ont composé un récit inoubliable.';
    document.getElementById('result-reason').textContent = victoryReason('player');
    document.getElementById('result-narrative').textContent =
      'B. rassemble assez de souvenirs pour écrire un dernier chapitre. La voix de V. reste entre les lignes.';
  } else if (result === 'ai') {
    document.getElementById('result-symbol').textContent = '💌';
    document.getElementById('result-title').textContent = 'V. a écrit le dernier chapitre';
    document.getElementById('result-subtitle').textContent = 'V. a composé un récit particulièrement marquant.';
    document.getElementById('result-reason').textContent = victoryReason('ai');
    document.getElementById('result-narrative').textContent =
      'V. rassemble assez de souvenirs pour écrire le dernier chapitre. La voix de B. en accompagne les lignes.';
  } else if (result === 'interrupted') {
    document.getElementById('result-symbol').textContent = '⚠';
    document.getElementById('result-title').textContent = 'Partie interrompue';
    document.getElementById('result-subtitle').textContent = 'Cette partie ne peut pas se poursuivre.';
    document.getElementById('result-reason').textContent =
      "V. n'a pas pu répondre à cause d'une erreur. Commencez une nouvelle histoire pour réessayer.";
    document.getElementById('result-narrative').textContent =
      'Le dernier mot manque encore à cette lettre. Vous pouvez relancer une histoire.';
  } else {
    document.getElementById('result-symbol').textContent = '🤝';
    document.getElementById('result-title').textContent = 'Deux histoires encore ouvertes';
    document.getElementById('result-subtitle').textContent = 'Aucun récit n’a encore trouvé son dénouement.';
    document.getElementById('result-reason').textContent =
      'B. a scellé ' + playerScore + ' rendez-vous ; V., ' + aiScore + '.';
    document.getElementById('result-narrative').textContent =
      'Aucune lettre ne se referme : B. et V. gardent encore des mots à se confier.';
  }

  if (!dialog.open) dialog.showModal();
}

function renderBuildInfo() {
  const info = window.BUILD_INFO;
  if (!info) return;

  const formatter = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'medium'
  });

  const generatedAt = new Date(info.generatedAt);
  const deployedAt = new Date(info.deployedAt);
  document.getElementById('build-number').textContent = `Build #${info.build}`;
  document.getElementById('build-generated').textContent = formatter.format(generatedAt);
  document.getElementById('build-generated').dateTime = info.generatedAt;
  document.getElementById('build-deployed').textContent = formatter.format(deployedAt);
  document.getElementById('build-deployed').dateTime = info.deployedAt;
}

document.getElementById('btn-new').onclick = startNewGame;
document.getElementById('btn-finish-turn').onclick = finishPlayerTurn;
document.getElementById('btn-hint').onclick = requestHint;
document.getElementById('btn-rematch').onclick = startNewGame;
document.getElementById('btn-review-board').onclick = () =>
  document.getElementById('result-dialog').close();
const rulesDialog = document.getElementById('rules-dialog');
document.getElementById('btn-rules').onclick = () => rulesDialog.showModal();
document.getElementById('btn-close-rules').onclick = () => rulesDialog.close();
rulesDialog.addEventListener('click', (event) => {
  if (event.target === rulesDialog) rulesDialog.close();
});
renderBuildInfo();
startNewGame();

