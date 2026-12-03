// The duel rules, pure and DOM-free so Node tests and the screenshot scenes
// can play real games through them. The Echo opens; each word must start
// with the last letter of the word before it. Letters that echo the previous
// word score double, for both duelists. First to the target score wins;
// run out of hearts and the Echo wins.

import {
  ECHO_MIN_REPLIES, ECHO_RESONANCE_CAP, ECHO_RESONANCE_STEP, LENGTH_BONUS_FROM,
  LENGTH_BONUS_PER_LETTER, LETTER_VALUES, MAX_WORD_LENGTH, MIN_WORD_LENGTH,
  SPEECHLESS_BONUS, STREAK_CAP, STREAK_STEP, TIMER_FLOOR, TIMER_SHRINK_PER_ROUND,
  WILD_DIVISOR,
} from './config.js';
import { isVaultWord, pickOpener, wordsStartingWith } from './words.js';

export const RESULT_NONE = 'none';
export const RESULT_VICTORY = 'victory';
export const RESULT_DEFEAT_SCORE = 'defeat-score';
export const RESULT_DEFEAT_HEARTS = 'defeat-hearts';

export function lastLetter(word) {
  return word[word.length - 1];
}

export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 0;
}

/** Score breakdown for `word` played against `previousWord`. */
export function scoreWord(word, previousWord, streak, wild) {
  const echoSet = new Set(previousWord);
  let base = 0;
  let echoBonus = 0;
  let echoCount = 0;
  const echoLetters = [];
  for (const letter of word) {
    const value = letterValue(letter);
    base += value;
    if (echoSet.has(letter)) {
      echoBonus += value;
      echoCount += 1;
      echoLetters.push(letter);
    }
  }
  const lengthBonus = Math.max(0, word.length - LENGTH_BONUS_FROM) * LENGTH_BONUS_PER_LETTER;
  const multiplier = 1 + STREAK_STEP * Math.min(streak, STREAK_CAP);
  let total = Math.round((base + echoBonus + lengthBonus) * multiplier);
  if (wild) total = Math.floor(total / WILD_DIVISOR);
  return { base, echoBonus, echoCount, echoLetters, lengthBonus, multiplier, total };
}

/** Why a word cannot be played right now, or null when it can. */
export function rejectionReason(state, word) {
  if (state.result !== RESULT_NONE) return 'The duel is over.';
  if (word.length < MIN_WORD_LENGTH) return `Too short — ${MIN_WORD_LENGTH}+ letters.`;
  if (word.length > MAX_WORD_LENGTH) return `Too long — ${MAX_WORD_LENGTH} letters at most.`;
  if (!state.wildArmed && word[0] !== state.requiredLetter) {
    return `Must start with ${state.requiredLetter.toUpperCase()}.`;
  }
  if (state.used.has(word)) return 'Already played this duel.';
  if (!isVaultWord(word)) return 'Not in the word vault.';
  return null;
}

export function turnSeconds(difficulty, round) {
  return Math.max(TIMER_FLOOR, difficulty.seconds - (round - 1) * TIMER_SHRINK_PER_ROUND);
}

export function createDuel(random, difficulty) {
  const state = {
    difficulty,
    round: 1,
    playerScore: 0,
    echoScore: 0,
    hearts: difficulty.hearts,
    streak: 0,
    bestStreak: 0,
    used: new Set(),
    chain: [],
    echoWord: '',
    requiredLetter: '',
    wildLeft: 1,
    wildArmed: false,
    result: RESULT_NONE,
    attempts: 0,
    accepted: 0,
    lastPlay: null,
    lastEchoPlay: null,
    speechlessCount: 0,
  };

  function recordPlay(who, word, scored, extra) {
    const play = { who, word, ...scored, ...extra };
    state.chain.push(play);
    state.used.add(word);
    return play;
  }

  function checkEnd() {
    if (state.playerScore >= difficulty.target) state.result = RESULT_VICTORY;
    else if (state.echoScore >= difficulty.target) state.result = RESULT_DEFEAT_SCORE;
    else if (state.hearts <= 0) state.result = RESULT_DEFEAT_HEARTS;
    return state.result !== RESULT_NONE;
  }

  /** The Echo answers `previousWord`. Returns its play, or null if speechless. */
  function echoReply(previousWord) {
    const letter = lastLetter(previousWord);
    let candidates = wordsStartingWith(letter, state.used);
    if (candidates.length === 0) return null;
    const answerable = candidates.filter(
      (w) => wordsStartingWith(lastLetter(w), state.used).length >= ECHO_MIN_REPLIES,
    );
    if (answerable.length > 0) candidates = answerable;
    const scored = candidates
      .map((w) => ({ word: w, score: scoreWord(w, previousWord, 0, false) }))
      .sort((a, b) => a.score.total - b.score.total);
    // Warm-up early, ruthless late: pick from a rising slice of the ranking.
    // Tuned so a good human races neck-and-neck: the Echo scores at roughly
    // four fifths of a strong player's pace and punishes coasting.
    const slice = state.round <= 2 ? [0.3, 0.65] : state.round <= 5 ? [0.55, 0.9] : [0.8, 1];
    const lo = Math.floor(scored.length * slice[0]);
    const hi = Math.max(lo + 1, Math.ceil(scored.length * slice[1]));
    const pick = scored[lo + Math.floor(random() * (hi - lo))];
    const resonance = 1 + ECHO_RESONANCE_STEP * Math.min(state.round - 1, ECHO_RESONANCE_CAP);
    const total = Math.round(pick.score.total * resonance);
    const play = recordPlay('echo', pick.word, { ...pick.score, total }, { resonance });
    state.echoScore += total;
    state.echoWord = pick.word;
    state.requiredLetter = lastLetter(pick.word);
    state.lastEchoPlay = play;
    return play;
  }

  function echoOpens() {
    const opener = pickOpener(random, state.used);
    const play = recordPlay('echo', opener, scoreWord(opener, '', 0, false), { opener: true });
    state.echoWord = opener;
    state.requiredLetter = lastLetter(opener);
    state.lastEchoPlay = play;
    return play;
  }

  /** After the player's word: Echo replies, or pays the speechless bonus. */
  function afterPlayerWord(playerPlay) {
    if (checkEnd()) return { echoPlay: null, speechless: false };
    const echoPlay = echoReply(playerPlay.word);
    if (echoPlay === null) {
      state.speechlessCount += 1;
      state.playerScore += SPEECHLESS_BONUS;
      playerPlay.speechlessBonus = SPEECHLESS_BONUS;
      if (!checkEnd()) echoOpens();
      return { echoPlay: null, speechless: true };
    }
    state.round += 1;
    checkEnd();
    return { echoPlay, speechless: false };
  }

  function submit(rawWord) {
    const word = String(rawWord).trim().toLowerCase();
    state.attempts += 1;
    const reason = rejectionReason(state, word);
    if (reason !== null) return { ok: false, reason, word };
    const wild = state.wildArmed;
    const scored = scoreWord(word, state.echoWord, state.streak, wild);
    const play = recordPlay('player', word, scored, { wild, speechlessBonus: 0 });
    state.playerScore += scored.total;
    state.accepted += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.lastPlay = play;
    if (wild) {
      state.wildArmed = false;
      state.wildLeft = 0;
    }
    const reply = afterPlayerWord(play);
    return { ok: true, word, play, ...reply };
  }

  /** Timeout or pass: lose a heart and the streak; the Echo answers itself. */
  function loseTurn(cause) {
    if (state.result !== RESULT_NONE) return { ok: false };
    state.hearts -= 1;
    state.streak = 0;
    state.wildArmed = false;
    if (checkEnd()) return { ok: true, cause, echoPlay: null };
    const echoPlay = echoReply(state.echoWord);
    if (echoPlay === null) echoOpens();
    state.round += 1;
    checkEnd();
    return { ok: true, cause, echoPlay };
  }

  function armWild() {
    if (state.wildLeft <= 0 || state.result !== RESULT_NONE) return false;
    state.wildArmed = !state.wildArmed;
    return state.wildArmed;
  }

  echoOpens();
  return { state, submit, loseTurn, armWild };
}
