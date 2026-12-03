// Drawing only: duel state in, DOM out. Tiles, HUD, feedback banner, the
// title / help / end panels. All text goes through textContent.

import { DIFFICULTIES } from './config.js';
import { RESULT_DEFEAT_HEARTS, RESULT_DEFEAT_SCORE, RESULT_VICTORY } from './duel.js';
import { VAULT_SIZE } from './words.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tileRow(word, options) {
  const row = el('div', 'tiles');
  const echoSet = options.echoOf ? new Set(options.echoOf) : null;
  [...word].forEach((letter, index) => {
    const tile = el('span', 'tile');
    if (options.kind) tile.classList.add(`tile-${options.kind}`);
    if (echoSet && echoSet.has(letter)) tile.classList.add('tile-echo');
    if (options.markFirst && index === 0) tile.classList.add(options.firstOk ? 'tile-first-ok' : 'tile-first-bad');
    tile.textContent = letter.toUpperCase();
    const value = el('small', 'tile-value', String(options.values?.[letter] ?? ''));
    tile.appendChild(value);
    row.appendChild(tile);
  });
  return row;
}

function scoreBar(label, score, target, className) {
  const wrap = el('div', `scorebar ${className}`);
  const head = el('div', 'scorebar-head');
  head.append(el('span', 'scorebar-label', label), el('span', 'scorebar-num', `${score} / ${target}`));
  const track = el('div', 'scorebar-track');
  const fill = el('div', 'scorebar-fill');
  fill.style.width = `${Math.min(100, (score / target) * 100)}%`;
  track.appendChild(fill);
  wrap.append(head, track);
  return wrap;
}

function heartsRow(hearts, maxHearts) {
  const row = el('span', 'hearts');
  for (let i = 0; i < maxHearts; i += 1) {
    row.appendChild(el('span', i < hearts ? 'heart heart-on' : 'heart', '♥'));
  }
  return row;
}

function chainStrip(chain) {
  const strip = el('div', 'chain');
  strip.appendChild(el('span', 'chain-label', 'CHAIN'));
  const recent = chain.slice(-7);
  for (const play of recent) {
    const chip = el('span', `chain-chip chain-${play.who}`);
    chip.textContent = play.word.toUpperCase();
    const pts = el('small', '', play.opener ? 'opens' : `+${play.total + (play.speechlessBonus || 0)}`);
    chip.appendChild(pts);
    strip.appendChild(chip);
    strip.appendChild(el('span', 'chain-arrow', '›'));
  }
  if (strip.lastChild) strip.removeChild(strip.lastChild);
  return strip;
}

function breakdownText(play) {
  const parts = [`${play.base} letters`];
  if (play.echoCount > 0) parts.push(`${play.echoCount} echo${play.echoCount === 1 ? '' : 'es'} +${play.echoBonus}`);
  if (play.lengthBonus > 0) parts.push(`length +${play.lengthBonus}`);
  if (play.multiplier > 1) parts.push(`streak ×${play.multiplier.toFixed(2).replace(/0$/, '')}`);
  if (play.resonance > 1) parts.push(`resonance ×${play.resonance.toFixed(1)}`);
  if (play.wild) parts.push('wild ÷2');
  return parts.join(' · ');
}

export function createRenderer(refs, letterValues) {
  const {
    hudScore, hudHearts, hudRound, timerFill, timerText, stage, titlePanel,
    endPanel, helpPanel, pausePanel, status,
  } = refs;

  function announce(message) {
    status.textContent = message;
  }

  function showOnly(panel) {
    for (const p of [titlePanel, endPanel, helpPanel, pausePanel]) {
      p.hidden = p !== panel;
    }
    stage.hidden = panel === titlePanel || panel === endPanel;
  }

  function renderHud(state, secondsLeft, secondsTotal) {
    hudScore.textContent = '';
    hudScore.append(
      scoreBar('YOU', state.playerScore, state.difficulty.target, 'scorebar-you'),
      scoreBar('ECHO', state.echoScore, state.difficulty.target, 'scorebar-echo'),
    );
    hudHearts.textContent = '';
    hudHearts.appendChild(heartsRow(state.hearts, state.difficulty.hearts));
    const streakText = state.streak >= 2 ? ` · streak ${state.streak}` : '';
    hudRound.textContent = `Round ${state.round}${streakText}`;
    const frac = secondsTotal > 0 ? Math.max(0, secondsLeft / secondsTotal) : 0;
    timerFill.style.width = `${frac * 100}%`;
    timerFill.classList.toggle('timer-low', secondsLeft <= 5.5);
    timerText.textContent = `${Math.ceil(secondsLeft)}s`;
  }

  function renderStage(state, ui) {
    stage.textContent = '';

    const echoPanel = el('section', 'panel echo-panel');
    const echoHead = el('div', 'panel-head');
    echoHead.appendChild(el('span', 'panel-title echo-title', 'THE ECHO SAYS'));
    if (state.lastEchoPlay && !state.lastEchoPlay.opener) {
      echoHead.appendChild(el('span', 'panel-note', `+${state.lastEchoPlay.total} · ${breakdownText(state.lastEchoPlay)}`));
    } else {
      echoHead.appendChild(el('span', 'panel-note', 'opening word'));
    }
    echoPanel.append(echoHead, tileRow(state.echoWord, { kind: 'echo', values: letterValues }));
    const need = el('p', 'need-line');
    if (state.wildArmed) {
      need.append('Wild letter armed — your word may start with ', el('strong', 'need-any', 'ANY letter'), ' (half points).');
    } else {
      need.append('Your word must start with ', el('strong', 'need-letter', state.requiredLetter.toUpperCase()));
    }
    echoPanel.appendChild(need);
    stage.appendChild(echoPanel);

    stage.appendChild(chainStrip(state.chain));

    const playerPanel = el('section', 'panel player-panel');
    const playerHead = el('div', 'panel-head');
    playerHead.appendChild(el('span', 'panel-title you-title', 'YOUR WORD'));
    playerHead.appendChild(el('span', 'panel-note', ui.previewText));
    playerPanel.appendChild(playerHead);
    const typed = ui.typed || '';
    if (typed.length > 0) {
      playerPanel.appendChild(tileRow(typed, {
        kind: 'you',
        echoOf: state.echoWord,
        values: letterValues,
        markFirst: true,
        firstOk: state.wildArmed || typed[0] === state.requiredLetter,
      }));
    } else {
      const ghost = el('div', 'tiles tiles-ghost');
      ghost.appendChild(el('span', 'ghost-text', state.wildArmed ? 'type any word…' : `type a word starting with ${state.requiredLetter.toUpperCase()}…`));
      playerPanel.appendChild(ghost);
    }
    const feedback = el('p', `feedback feedback-${ui.feedbackKind || 'info'}`, ui.feedback || '');
    if (ui.shake) feedback.classList.add('shake');
    playerPanel.appendChild(feedback);
    stage.appendChild(playerPanel);
  }

  function renderTitle(best, difficultyId, onPickDifficulty) {
    showOnly(titlePanel);
    titlePanel.textContent = '';
    titlePanel.appendChild(el('h1', 'game-title', 'ECHO DUEL'));
    titlePanel.appendChild(el('p', 'tagline', 'A word-chain duel where letters echo back — and pay double.'));

    const how = el('section', 'howto');
    how.appendChild(el('h2', '', 'HOW TO PLAY'));
    const rules = el('ol', 'rules');
    const lines = [
      'The Echo plays a word. Answer with a word that starts with its LAST letter.',
      'ECHO LETTERS PAY DOUBLE: any letter of your word that also appears in the Echo’s word scores twice (gold tiles).',
      'Longer words and rare letters (J, Q, X, Z) pay more. Chain good words to build a streak multiplier.',
      'First to the target score wins. A timeout or a pass costs a heart — lose all 3 and the Echo wins.',
      'End your word on a letter the Echo cannot answer and it is SPEECHLESS: +40 bonus.',
    ];
    for (const line of lines) rules.appendChild(el('li', '', line));
    how.appendChild(rules);

    const example = el('div', 'example');
    example.appendChild(el('span', 'example-label', 'EXAMPLE'));
    example.appendChild(tileRow('ember', { kind: 'echo', values: letterValues }));
    example.appendChild(el('span', 'example-arrow', '→'));
    example.appendChild(tileRow('river', { kind: 'you', echoOf: 'ember', values: letterValues }));
    example.appendChild(el('span', 'example-note', 'RIVER starts with R; E and R echo EMBER, so they pay double.'));
    how.appendChild(example);
    how.appendChild(el('p', 'controls-line', 'Controls: type a word · Enter or PLAY to submit · WILD LETTER once per duel · PASS costs a heart · Esc pauses.'));
    titlePanel.appendChild(how);

    const diffRow = el('div', 'diff-row');
    for (const diff of Object.values(DIFFICULTIES)) {
      const btn = el('button', `diff-btn${diff.id === difficultyId ? ' diff-on' : ''}`);
      btn.type = 'button';
      btn.append(el('strong', '', diff.label), el('small', '', diff.blurb));
      btn.addEventListener('click', () => onPickDifficulty(diff.id));
      diffRow.appendChild(btn);
    }
    titlePanel.appendChild(diffRow);

    const start = el('button', 'start-btn', 'START DUEL');
    start.type = 'button';
    start.id = 'start-btn';
    titlePanel.appendChild(start);
    titlePanel.appendChild(el('p', 'title-foot', `${VAULT_SIZE} words in the vault · best score ${best} · plays offline, no account`));
    return start;
  }

  function renderEnd(state, best, isNewBest) {
    showOnly(endPanel);
    endPanel.textContent = '';
    const won = state.result === RESULT_VICTORY;
    endPanel.appendChild(el('h1', `end-title ${won ? 'end-win' : 'end-lose'}`, won ? 'VICTORY!' : 'THE ECHO WINS'));
    const why = won
      ? `You reached ${state.difficulty.target} first.`
      : state.result === RESULT_DEFEAT_HEARTS
        ? 'Out of hearts — the chain broke.'
        : 'The Echo reached the target first.';
    endPanel.appendChild(el('p', 'end-why', why));

    const bars = el('div', 'end-bars');
    bars.append(
      scoreBar('YOU', state.playerScore, state.difficulty.target, 'scorebar-you'),
      scoreBar('ECHO', state.echoScore, state.difficulty.target, 'scorebar-echo'),
    );
    endPanel.appendChild(bars);

    const accuracy = state.attempts > 0 ? Math.round((state.accepted / state.attempts) * 100) : 100;
    const stats = el('div', 'stats');
    const stat = (label, value) => {
      const box = el('div', 'stat');
      box.append(el('strong', '', String(value)), el('small', '', label));
      return box;
    };
    stats.append(
      stat('best streak', state.bestStreak),
      stat('words played', state.accepted),
      stat('accuracy', `${accuracy}%`),
      stat('speechless ×', state.speechlessCount),
      stat(isNewBest ? 'new best!' : 'best score', best),
    );
    endPanel.appendChild(stats);

    const recap = el('section', 'recap');
    recap.appendChild(el('h2', '', 'THE CHAIN'));
    const list = el('div', 'recap-list');
    for (const play of state.chain) {
      const chip = el('span', `chain-chip chain-${play.who}`);
      chip.textContent = play.word.toUpperCase();
      chip.appendChild(el('small', '', play.opener ? 'opens' : `+${play.total + (play.speechlessBonus || 0)}`));
      list.appendChild(chip);
    }
    recap.appendChild(list);
    endPanel.appendChild(recap);

    const again = el('button', 'start-btn', 'PLAY AGAIN');
    again.type = 'button';
    again.id = 'again-btn';
    endPanel.appendChild(again);
    const change = el('button', 'ghost-btn', 'Change difficulty');
    change.type = 'button';
    change.id = 'change-btn';
    endPanel.appendChild(change);
    return { again, change };
  }

  function renderHelp() {
    helpPanel.textContent = '';
    helpPanel.appendChild(el('h2', '', 'HOW TO PLAY'));
    const lines = [
      'Answer the Echo’s word with a word starting with its last letter. Every word must be in the vault and unused this duel.',
      'Gold letters echo the Echo’s word and pay double. Length beyond 4 letters pays +4 each. Streaks multiply: +15% per chained word, up to ×1.75.',
      'Invalid words are free — fix them and try again. The clock is the danger: timeout or PASS costs a heart and your streak.',
      'WILD LETTER (once per duel): play any starting letter for half points. End on X, Z or Q and the Echo may be speechless (+40).',
      'The Echo scores too, picks richer words each round, and resonates louder (up to ×1.8). First to the target wins.',
    ];
    for (const line of lines) helpPanel.appendChild(el('p', 'help-line', line));
    const close = el('button', 'start-btn', 'BACK TO THE DUEL');
    close.type = 'button';
    close.id = 'help-close';
    helpPanel.appendChild(close);
    return close;
  }

  function renderPause() {
    pausePanel.textContent = '';
    pausePanel.appendChild(el('h2', '', 'PAUSED'));
    pausePanel.appendChild(el('p', 'help-line', 'The Echo waits. Your clock is stopped.'));
    const resume = el('button', 'start-btn', 'RESUME');
    resume.type = 'button';
    resume.id = 'resume-btn';
    pausePanel.appendChild(resume);
    return resume;
  }

  return { announce, showOnly, renderHud, renderStage, renderTitle, renderEnd, renderHelp, renderPause };
}
