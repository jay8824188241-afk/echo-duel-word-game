// Screenshot scenes behind ?shot=howto|play|echo|end. Each scene plays a
// real duel through the real rules with a greedy scripted player (best
// scoring word each turn, echo-hunting when the scene needs gold tiles), so
// every frame is a state a person can actually reach. Same seed, same frame.

import { DIFFICULTIES } from './config.js';
import { createDuel, lastLetter, RESULT_NONE, scoreWord, turnSeconds } from './duel.js';
import { createRandom } from './random.js';
import { wordsStartingWith } from './words.js';

function replyCount(state, letter) {
  return wordsStartingWith(letter, state.used).length;
}

/** The greedy player's word: best score, favouring endings the Echo hates. */
function greedyWord(state) {
  const candidates = wordsStartingWith(state.requiredLetter, state.used);
  let best = null;
  let bestKey = -Infinity;
  for (const word of candidates) {
    const scored = scoreWord(word, state.echoWord, state.streak, false);
    const key = scored.total + Math.max(0, 6 - replyCount(state, lastLetter(word))) * 4;
    if (key > bestKey) {
      bestKey = key;
      best = word;
    }
  }
  return best;
}

/** A word chosen for its echoes first, score second. */
function echoWord(state) {
  const candidates = wordsStartingWith(state.requiredLetter, state.used);
  let best = null;
  let bestKey = -Infinity;
  for (const word of candidates) {
    const scored = scoreWord(word, state.echoWord, state.streak, false);
    const key = scored.echoCount * 100 + scored.total;
    if (key > bestKey) {
      bestKey = key;
      best = word;
    }
  }
  return best;
}

function previewText(state, typed) {
  if (!typed) return 'gold letters pay double';
  const scored = scoreWord(typed, state.echoWord, state.streak, state.wildArmed);
  const echoPart = scored.echoCount > 0 ? ` · ${scored.echoCount} echo${scored.echoCount === 1 ? '' : 'es'}` : '';
  return `worth ${scored.total} pts${echoPart}`;
}

export function stageShot(name, seed) {
  const difficulty = DIFFICULTIES.sharp;
  if (name === 'howto') {
    return { screen: 'title', difficultyId: difficulty.id, best: 212 };
  }
  const duel = createDuel(createRandom(seed), difficulty);
  const state = duel.state;
  const total = () => turnSeconds(difficulty, state.round);

  if (name === 'play') {
    duel.submit(greedyWord(state));
    duel.submit(greedyWord(state));
    const typed = echoWord(state);
    return {
      screen: 'play',
      duel,
      secondsLeft: total() * 0.62,
      secondsTotal: total(),
      ui: {
        typed,
        previewText: previewText(state, typed),
        feedback: 'Gold letters echo the Echo’s word — they pay double.',
        feedbackKind: 'info',
        shake: false,
      },
    };
  }

  if (name === 'echo') {
    duel.submit(greedyWord(state));
    const result = duel.submit(echoWord(state));
    const play = result.play;
    const echoNote = result.speechless
      ? 'The Echo is speechless! +40'
      : `The Echo answers ${result.echoPlay.word.toUpperCase()} (+${result.echoPlay.total}).`;
    return {
      screen: 'play',
      duel,
      secondsLeft: total() * 0.8,
      secondsTotal: total(),
      ui: {
        typed: '',
        previewText: 'gold letters pay double',
        feedback: `+${play.total} · ${play.echoCount} echoes · streak ×${play.multiplier.toFixed(2).replace(/0$/, '')} — ${echoNote}`,
        feedbackKind: 'good',
        shake: false,
      },
    };
  }

  // end: a strong-but-human player (random pick among the top scoring
  // words) plays to a finish, so the end frame shows a real race.
  const playerRandom = createRandom(seed + 999);
  let guard = 0;
  while (state.result === RESULT_NONE && guard < 120) {
    const candidates = wordsStartingWith(state.requiredLetter, state.used).filter((w) => w.length <= 8);
    if (candidates.length === 0) {
      duel.loseTurn('pass');
    } else {
      const scored = candidates
        .map((w) => ({ w, t: scoreWord(w, state.echoWord, state.streak, false).total }))
        .sort((a, b) => b.t - a.t);
      const top = scored.slice(0, Math.max(3, Math.ceil(scored.length * 0.35)));
      duel.submit(top[Math.floor(playerRandom() * top.length)].w);
    }
    guard += 1;
  }
  return { screen: 'end', duel, best: Math.max(state.playerScore, 212), isNewBest: state.playerScore >= 212 };
}
