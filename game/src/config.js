// Echo Duel tuning: difficulties, letter values, scoring constants and every
// number the duel rules use. Render and input read these; nothing here knows
// about the DOM.

/** Seconds shrink a little each round so late turns feel tense, never impossible. */
export const TIMER_FLOOR = 12;
export const TIMER_SHRINK_PER_ROUND = 1;

export const DIFFICULTIES = {
  casual: { id: 'casual', label: 'Casual', seconds: 45, target: 200, hearts: 3, blurb: '45s a turn · first to 200' },
  sharp: { id: 'sharp', label: 'Sharp', seconds: 30, target: 250, hearts: 3, blurb: '30s a turn · first to 250' },
  master: { id: 'master', label: 'Master', seconds: 20, target: 300, hearts: 3, blurb: '20s a turn · first to 300' },
};
export const DEFAULT_DIFFICULTY = 'sharp';

/** Scrabble-style letter values: rare letters are worth chasing. */
export const LETTER_VALUES = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 12;

/** Scoring: base letter sum, echo letters pay their value again, length pays
 *  beyond four letters, and a streak multiplies the whole word. */
export const LENGTH_BONUS_PER_LETTER = 4;
export const LENGTH_BONUS_FROM = 4;
export const STREAK_STEP = 0.15;
export const STREAK_CAP = 5;
export const SPEECHLESS_BONUS = 40;
export const WILD_DIVISOR = 2;

/** The Echo resonates louder each round: its word scores are multiplied by
 *  1 + step × (round − 1), capped, so late rounds stay a real race. */
export const ECHO_RESONANCE_STEP = 0.1;
export const ECHO_RESONANCE_CAP = 8;

/** The Echo keeps the chain answerable: it prefers words whose last letter
 *  still leaves the player at least this many unused replies. */
export const ECHO_MIN_REPLIES = 3;

export const BEST_KEY = 'echo-duel.best';
export const MUTE_KEY = 'echo-duel.muted';
