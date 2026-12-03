// Boot and the turn clock. Screens: title, play, help, paused, end.
// ?shot=howto|play|echo|end&seed=N stages a screenshot scene instead of
// running the clock, paints it and flags readiness for the camera.

import { BEST_KEY, DEFAULT_DIFFICULTY, DIFFICULTIES, LETTER_VALUES } from './config.js';
import { createAudio } from './audio.js';
import { createDuel, RESULT_NONE, scoreWord, turnSeconds } from './duel.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const refs = {
  hudScore: document.getElementById('hud-score'),
  hudHearts: document.getElementById('hud-hearts'),
  hudRound: document.getElementById('hud-round'),
  timerFill: document.getElementById('timer-fill'),
  timerText: document.getElementById('timer-text'),
  stage: document.getElementById('stage'),
  titlePanel: document.getElementById('title-panel'),
  endPanel: document.getElementById('end-panel'),
  helpPanel: document.getElementById('help-panel'),
  pausePanel: document.getElementById('pause-panel'),
  status: document.getElementById('status'),
  controls: document.getElementById('controls'),
};

const renderer = createRenderer(refs, LETTER_VALUES);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off; the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, seed);
  refs.controls.hidden = scene.screen !== 'play';
  if (scene.screen === 'title') {
    renderer.renderTitle(scene.best, scene.difficultyId, () => {});
    renderer.renderHud(
      { playerScore: 0, echoScore: 0, difficulty: DIFFICULTIES[scene.difficultyId], hearts: 3, round: 1, streak: 0 },
      DIFFICULTIES[scene.difficultyId].seconds,
      DIFFICULTIES[scene.difficultyId].seconds,
    );
  } else if (scene.screen === 'end') {
    renderer.renderHud(scene.duel.state, 0, 1);
    renderer.renderEnd(scene.duel.state, scene.best, scene.isNewBest);
  } else {
    renderer.showOnly(null);
    refs.stage.hidden = false;
    renderer.renderHud(scene.duel.state, scene.secondsLeft, scene.secondsTotal);
    renderer.renderStage(scene.duel.state, scene.ui);
  }
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
      document.body.dataset.ready = '1';
    });
  });
}

function runGame() {
  let difficultyId = DEFAULT_DIFFICULTY;
  let best = readBest();
  let duel = null;
  let screen = 'title';
  let typed = '';
  let feedback = '';
  let feedbackKind = 'info';
  let shake = false;
  let secondsLeft = 0;
  let secondsTotal = 1;
  let lastTickSecond = -1;
  let lastFrame = performance.now();

  const input = createInput(
    {
      wordInput: document.getElementById('word-input'),
      playBtn: document.getElementById('play-btn'),
      wildBtn: document.getElementById('wild-btn'),
      passBtn: document.getElementById('pass-btn'),
      helpBtn: document.getElementById('help-btn'),
      soundBtn: document.getElementById('sound-btn'),
      pauseBtn: document.getElementById('pause-btn'),
    },
    {
      onType(value) {
        typed = value;
        shake = false;
        audio.type();
        draw();
      },
      onSubmit() {
        if (screen === 'play') submitWord();
      },
      onWild() {
        if (screen !== 'play') return;
        duel.armWild();
        input.setWild(duel.state);
        feedback = duel.state.wildArmed ? 'Wild letter armed — any start, half points.' : 'Wild letter put away.';
        feedbackKind = 'info';
        draw();
        input.focusWord();
      },
      onPass() {
        if (screen === 'play') loseTurn('pass', 'You pass. The Echo answers itself.');
      },
      onHelp() {
        if (screen === 'play' || screen === 'title') openHelp();
      },
      onSound() {
        input.setSound(audio.toggleMute());
      },
      onPause() {
        if (screen === 'play') openPause();
      },
      onEscape() {
        if (screen === 'play') openPause();
        else if (screen === 'paused' || screen === 'help') closeOverlay();
      },
      onConfirm() {
        if (screen === 'title') startDuel();
        else if (screen === 'end') startDuel();
      },
    },
  );
  input.setSound(audio.muted);

  function previewText() {
    if (!duel || typed.length === 0) return 'gold letters pay double';
    const scored = scoreWord(typed, duel.state.echoWord, duel.state.streak, duel.state.wildArmed);
    const echoPart = scored.echoCount > 0 ? ` · ${scored.echoCount} echo${scored.echoCount === 1 ? '' : 'es'}` : '';
    return `worth ${scored.total} pts${echoPart}`;
  }

  function draw() {
    if (!duel) return;
    renderer.renderHud(duel.state, secondsLeft, secondsTotal);
    renderer.renderStage(duel.state, { typed, previewText: previewText(), feedback, feedbackKind, shake });
  }

  function showTitle() {
    screen = 'title';
    refs.controls.hidden = true;
    const startBtn = renderer.renderTitle(best, difficultyId, (id) => {
      difficultyId = id;
      showTitle();
    });
    startBtn.addEventListener('click', startDuel);
    renderer.renderHud(
      { playerScore: 0, echoScore: 0, difficulty: DIFFICULTIES[difficultyId], hearts: DIFFICULTIES[difficultyId].hearts, round: 1, streak: 0 },
      DIFFICULTIES[difficultyId].seconds,
      DIFFICULTIES[difficultyId].seconds,
    );
    renderer.announce('Echo Duel. Choose a difficulty and press Start Duel.');
  }

  function startDuel() {
    duel = createDuel(createRandom(Math.floor(Math.random() * 4294967296)), DIFFICULTIES[difficultyId]);
    screen = 'play';
    typed = '';
    feedback = `The Echo opens with ${duel.state.echoWord.toUpperCase()}. Answer with ${duel.state.requiredLetter.toUpperCase()}…`;
    feedbackKind = 'info';
    shake = false;
    secondsTotal = turnSeconds(duel.state.difficulty, duel.state.round);
    secondsLeft = secondsTotal;
    lastTickSecond = -1;
    renderer.showOnly(null);
    refs.stage.hidden = false;
    refs.controls.hidden = false;
    input.clearWord();
    input.setEnabled(true);
    input.setWild(duel.state);
    draw();
    input.focusWord();
    renderer.announce(feedback);
  }

  function resetClock() {
    secondsTotal = turnSeconds(duel.state.difficulty, duel.state.round);
    secondsLeft = secondsTotal;
    lastTickSecond = -1;
  }

  function endDuel() {
    screen = 'end';
    const score = duel.state.playerScore;
    const isNewBest = score > best;
    if (isNewBest) {
      best = score;
      saveBest(best);
    }
    refs.controls.hidden = true;
    const { again, change } = renderer.renderEnd(duel.state, best, isNewBest);
    again.addEventListener('click', startDuel);
    change.addEventListener('click', showTitle);
    if (duel.state.result === 'victory') audio.win();
    else audio.lose();
    renderer.announce(`Duel over. You ${duel.state.playerScore}, Echo ${duel.state.echoScore}.`);
  }

  function submitWord() {
    const result = duel.submit(typed);
    if (!result.ok) {
      feedback = result.reason;
      feedbackKind = 'bad';
      shake = true;
      audio.bad();
      draw();
      renderer.announce(result.reason);
      input.focusWord();
      return;
    }
    const play = result.play;
    typed = '';
    input.clearWord();
    input.setWild(duel.state);
    audio.good(play.echoCount);
    if (duel.state.result !== RESULT_NONE) {
      feedback = `+${play.total}!`;
      draw();
      endDuel();
      return;
    }
    const echoNote = result.speechless
      ? `Speechless! +40 bonus. The Echo reopens with ${duel.state.echoWord.toUpperCase()}.`
      : `The Echo answers ${result.echoPlay.word.toUpperCase()} (+${result.echoPlay.total}).`;
    feedback = `+${play.total} · ${play.echoCount} echo${play.echoCount === 1 ? '' : 'es'} · streak ×${play.multiplier.toFixed(2).replace(/0$/, '')} — ${echoNote}`;
    feedbackKind = 'good';
    shake = false;
    resetClock();
    draw();
    renderer.announce(feedback);
    input.focusWord();
  }

  function loseTurn(cause, message) {
    duel.loseTurn(cause);
    typed = '';
    input.clearWord();
    input.setWild(duel.state);
    audio.bad();
    if (duel.state.result !== RESULT_NONE) {
      draw();
      endDuel();
      return;
    }
    feedback = `${message} −1 heart. Now answer ${duel.state.requiredLetter.toUpperCase()}…`;
    feedbackKind = 'bad';
    shake = false;
    resetClock();
    draw();
    renderer.announce(feedback);
    input.focusWord();
  }

  function openHelp() {
    screen = 'help';
    const close = renderer.renderHelp();
    renderer.showOnly(refs.helpPanel);
    close.addEventListener('click', closeOverlay);
  }

  function openPause() {
    screen = 'paused';
    const resume = renderer.renderPause();
    renderer.showOnly(refs.pausePanel);
    resume.addEventListener('click', closeOverlay);
  }

  function closeOverlay() {
    screen = duel && duel.state.result === RESULT_NONE ? 'play' : 'title';
    if (screen === 'play') {
      renderer.showOnly(null);
      refs.stage.hidden = false;
      draw();
      input.focusWord();
    } else {
      showTitle();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastFrame) / 1000, 0.25);
    lastFrame = now;
    if (screen !== 'play') return;
    secondsLeft -= dt;
    const whole = Math.ceil(secondsLeft);
    if (whole !== lastTickSecond) {
      lastTickSecond = whole;
      if (whole <= 5 && whole > 0) audio.tick();
      renderer.renderHud(duel.state, Math.max(0, secondsLeft), secondsTotal);
    } else {
      // Smooth bar without rebuilding the stage.
      refs.timerFill.style.width = `${Math.max(0, (secondsLeft / secondsTotal) * 100)}%`;
    }
    if (secondsLeft <= 0) loseTurn('timeout', 'Time! The Echo keeps the chain.');
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') openPause();
  });

  showTitle();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
