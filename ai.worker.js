// Table pré-calculée des 54*54*54 combinaisons pour évaluation en O(1)
const COMBO_TABLE = new Int16Array(54 * 54 * 54);

function initComboTable() {
  for (let a = 0; a < 54; a++) {
    const ca = Math.floor(a / 9), va = (a % 9) + 1;
    for (let b = 0; b < 54; b++) {
      const cb = Math.floor(b / 9), vb = (b % 9) + 1;
      for (let c = 0; c < 54; c++) {
        const cc = Math.floor(c / 9), vc = (c % 9) + 1;
        let v0 = va, v1 = vb, v2 = vc, t;
        if (v0 > v1) { t = v0; v0 = v1; v1 = t; }
        if (v1 > v2) { t = v1; v1 = v2; v2 = t; }
        if (v0 > v1) { t = v0; v0 = v1; v1 = t; }
        const sum = v0 + v1 + v2;
        const flush = (ca === cb && cb === cc);
        const straight = (v0 + 1 === v1 && v1 + 1 === v2);
        let score = sum;
        if (flush && straight) score = 400 + sum;
        else if (v0 === v1 && v1 === v2) score = 300 + sum;
        else if (flush) score = 200 + sum;
        else if (straight) score = 100 + sum;
        COMBO_TABLE[(a * 54 + b) * 54 + c] = score;
      }
    }
  }
}
initComboTable();

const eval3 = (a, b, c) => COMBO_TABLE[(a * 54 + b) * 54 + c];

function getProvableClaims(stones, side, unknownPool) {
  const claims = [];
  const oppSide = side === 'ai' ? 'player' : 'ai';

  for (let i = 0; i < 9; i++) {
    const s = stones[i];
    if (s.owner !== null || s[side].length < 3) continue;
    const myScore = eval3(s[side][0], s[side][1], s[side][2]);
    const opp = s[oppSide];

    if (opp.length === 3) {
      const oppScore = eval3(opp[0], opp[1], opp[2]);
      if (myScore > oppScore || (myScore === oppScore && s.firstToThree === side)) {
        claims.push(i);
      }
      continue;
    }

    let beaten = false;
    const n = unknownPool.length;
    if (opp.length === 2) {
      for (let x = 0; x < n; x++) {
        if (eval3(opp[0], opp[1], unknownPool[x]) > myScore) { beaten = true; break; }
      }
    } else if (opp.length === 1) {
      for (let x = 0; x < n && !beaten; x++) {
        for (let y = x + 1; y < n; y++) {
          if (eval3(opp[0], unknownPool[x], unknownPool[y]) > myScore) { beaten = true; break; }
        }
      }
    } else {
      for (let x = 0; x < n && !beaten; x++) {
        for (let y = x + 1; y < n && !beaten; y++) {
          for (let z = y + 1; z < n; z++) {
            if (eval3(unknownPool[x], unknownPool[y], unknownPool[z]) > myScore) { beaten = true; break; }
          }
        }
      }
    }
    if (!beaten) claims.push(i);
  }
  return claims;
}

function evaluateBoardState(stones) {
  let score = 0;
  let aiWon = 0, plWon = 0;

  const weights = new Float32Array(9).fill(1.0);
  for (let i = 0; i <= 6; i++) {
    const owners = [stones[i].owner, stones[i+1].owner, stones[i+2].owner];
    const aiCnt = (owners[0] === 'ai') + (owners[1] === 'ai') + (owners[2] === 'ai');
    const plCnt = (owners[0] === 'player') + (owners[1] === 'player') + (owners[2] === 'player');
    if (aiCnt === 3) return 100000;
    if (plCnt === 3) return -100000;
    if (aiCnt === 2 && plCnt === 0) {
      for (let k = 0; k < 3; k++) if (owners[k] === null) weights[i + k] += 3.5;
    }
    if (plCnt === 2 && aiCnt === 0) {
      for (let k = 0; k < 3; k++) if (owners[k] === null) weights[i + k] += 4.0;
    }
  }

  for (let i = 0; i < 9; i++) {
    const s = stones[i];
    if (s.owner === 'ai') { aiWon++; score += 120 * weights[i]; continue; }
    if (s.owner === 'player') { plWon++; score -= 120 * weights[i]; continue; }

    const aiC = s.ai, plC = s.player;
    let stoneEst = 0;

    if (aiC.length === 3) {
      stoneEst += (eval3(aiC[0], aiC[1], aiC[2]) - 150) * 0.35;
    } else if (aiC.length === 2) {
      stoneEst += partialPotential(aiC[0], aiC[1]);
    } else if (aiC.length === 1) {
      stoneEst += ((aiC[0] % 9) + 1) * 1.5;
    }

    if (plC.length === 3) {
      stoneEst -= (eval3(plC[0], plC[1], plC[2]) - 150) * 0.35;
    } else if (plC.length === 2) {
      stoneEst -= partialPotential(plC[0], plC[1]);
    } else if (plC.length === 1) {
      stoneEst -= ((plC[0] % 9) + 1) * 1.5;
    }

    if (aiC.length === 3 && plC.length <= 1 && eval3(aiC[0], aiC[1], aiC[2]) < 215) {
      stoneEst -= 25;
    }

    score += stoneEst * weights[i];
  }

  if (aiWon >= 5) return 100000;
  if (plWon >= 5) return -100000;
  return score;
}

function partialPotential(a, b) {
  const ca = Math.floor(a / 9), va = (a % 9) + 1;
  const cb = Math.floor(b / 9), vb = (b % 9) + 1;
  const diff = Math.abs(va - vb);
  let pot = (va + vb) * 1.4;
  if (ca === cb && (diff === 1 || diff === 2)) pot += 38;
  else if (va === vb) pot += 30;
  else if (ca === cb) pot += 16;
  else if (diff === 1 || diff === 2) pot += 12;
  return pot;
}

function computeBestMove(aiHand, stones, deckCount, playerHandSize, timeBudgetMs) {
  const deadline = performance.now() + timeBudgetMs;
  const seen = new Uint8Array(54);
  for (const c of aiHand) seen[c] = 1;
  for (let i = 0; i < 9; i++) {
    for (const c of stones[i].player) seen[c] = 1;
    for (const c of stones[i].ai) seen[c] = 1;
  }
  const unknown = [];
  for (let id = 0; id < 54; id++) if (!seen[id]) unknown.push(id);

  const claimsBefore = getProvableClaims(stones, 'ai', unknown);
  const simStonesBase = JSON.parse(JSON.stringify(stones));
  for (const idx of claimsBefore) simStonesBase[idx].owner = 'ai';

  const moves = [];
  for (const cardId of aiHand) {
    for (let sIdx = 0; sIdx < 9; sIdx++) {
      if (simStonesBase[sIdx].owner === null && simStonesBase[sIdx].ai.length < 3) {
        moves.push({ cardId, stoneIdx: sIdx, totalScore: 0, visits: 0 });
      }
    }
  }

  if (moves.length === 0) {
    return { claimsBefore, stoneIdx: null, cardId: null, claimsAfter: [], simCount: 0 };
  }

  let simCount = 0;
  const simulatedPlayerHandSize = Math.max(0, Math.min(playerHandSize, unknown.length));
  const simulatedDeckCount = Math.max(
    0,
    Math.min(deckCount, unknown.length - simulatedPlayerHandSize)
  );

  while (performance.now() < deadline) {
    let chosenMove = moves[0];
    let bestUcb = -Infinity;
    const logTotal = Math.log(simCount + 1);
    let foundUnvisited = false;

    for (let m = 0; m < moves.length; m++) {
      const mv = moves[m];
      if (mv.visits === 0) {
        chosenMove = mv;
        foundUnvisited = true;
        break;
      }
      const ucb = (mv.totalScore / mv.visits) + 45 * Math.sqrt(logTotal / mv.visits);
      if (ucb > bestUcb) { bestUcb = ucb; chosenMove = mv; }
    }

    if (!foundUnvisited && chosenMove.visits === 0) chosenMove = moves[0];

    const pool = unknown.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }

    const st = simStonesBase.map(s => ({
      ai: s.ai.slice(),
      player: s.player.slice(),
      owner: s.owner,
      firstToThree: s.firstToThree
    }));

    st[chosenMove.stoneIdx].ai.push(chosenMove.cardId);
    if (st[chosenMove.stoneIdx].ai.length === 3 && st[chosenMove.stoneIdx].firstToThree === null) {
      st[chosenMove.stoneIdx].firstToThree = 'ai';
    }

    let pHand = pool.slice(0, simulatedPlayerHandSize);
    let aHand = aiHand.filter(c => c !== chosenMove.cardId);
    const deck = pool.slice(
      simulatedPlayerHandSize,
      simulatedPlayerHandSize + simulatedDeckCount
    );
    let deckIdx = 0;
    if (deckIdx < deck.length) aHand.push(deck[deckIdx++]);

    for (let ply = 0; ply < 4; ply++) {
      const side = (ply % 2 === 0) ? 'player' : 'ai';
      const hand = (side === 'player') ? pHand : aHand;
      if (hand.length === 0) continue;

      let bestRollScore = (side === 'ai') ? -Infinity : Infinity;
      let bestC = -1, bestS = -1;

      for (let h = 0; h < hand.length; h++) {
        for (let sIdx = 0; sIdx < 9; sIdx++) {
          if (st[sIdx].owner !== null || st[sIdx][side].length >= 3) continue;
          st[sIdx][side].push(hand[h]);
          const val = evaluateBoardState(st);
          st[sIdx][side].pop();
          if ((side === 'ai' && val > bestRollScore) || (side === 'player' && val < bestRollScore)) {
            bestRollScore = val;
            bestC = h;
            bestS = sIdx;
          }
        }
      }

      if (bestS === -1) continue;
      st[bestS][side].push(hand[bestC]);
      if (st[bestS][side].length === 3 && st[bestS].firstToThree === null) {
        st[bestS].firstToThree = side;
      }
      hand.splice(bestC, 1);
      if (deckIdx < deck.length) hand.push(deck[deckIdx++]);
    }

    const evalResult = evaluateBoardState(st);
    chosenMove.totalScore += evalResult;
    chosenMove.visits++;
    simCount++;
  }

  moves.sort((a, b) => {
    const aScore = a.visits > 0 ? a.totalScore / a.visits : -Infinity;
    const bScore = b.visits > 0 ? b.totalScore / b.visits : -Infinity;
    return bScore - aScore;
  });
  const best = moves[0];

  simStonesBase[best.stoneIdx].ai.push(best.cardId);
  if (simStonesBase[best.stoneIdx].ai.length === 3 && simStonesBase[best.stoneIdx].firstToThree === null) {
    simStonesBase[best.stoneIdx].firstToThree = 'ai';
  }
  const claimsAfter = getProvableClaims(simStonesBase, 'ai', unknown);

  return {
    claimsBefore,
    stoneIdx: best.stoneIdx,
    cardId: best.cardId,
    claimsAfter,
    simCount
  };
}

self.onmessage = (e) => {
  if (e.data.type !== 'THINK') return;
  const { gameId, aiHand, stones, deckCount, playerHandSize, timeBudgetMs } = e.data;
  const result = computeBestMove(aiHand, stones, deckCount, playerHandSize, timeBudgetMs);
  self.postMessage({ type: 'MOVE', gameId, ...result });
};
