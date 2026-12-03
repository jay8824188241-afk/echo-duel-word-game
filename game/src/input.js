// Input wiring: the text box, the duel buttons and the keyboard. Typing is
// filtered to letters; Enter submits; Escape pauses or closes panels.

export function cleanWord(value) {
  return String(value).toLowerCase().replace(/[^a-z]/g, '').slice(0, 12);
}

export function createInput(refs, handlers) {
  const { wordInput, playBtn, wildBtn, passBtn, helpBtn, soundBtn, pauseBtn } = refs;

  wordInput.addEventListener('input', () => {
    const cleaned = cleanWord(wordInput.value);
    if (cleaned !== wordInput.value) wordInput.value = cleaned;
    handlers.onType(cleaned);
  });
  wordInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handlers.onSubmit();
    }
  });
  playBtn.addEventListener('click', () => handlers.onSubmit());
  wildBtn.addEventListener('click', () => handlers.onWild());
  passBtn.addEventListener('click', () => handlers.onPass());
  helpBtn.addEventListener('click', () => handlers.onHelp());
  soundBtn.addEventListener('click', () => handlers.onSound());
  pauseBtn.addEventListener('click', () => handlers.onPause());

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') handlers.onEscape();
    if (event.key === 'Enter' && document.activeElement !== wordInput) handlers.onConfirm();
  });

  return {
    focusWord() {
      wordInput.focus();
    },
    clearWord() {
      wordInput.value = '';
    },
    setWord(value) {
      wordInput.value = value;
    },
    setEnabled(enabled) {
      wordInput.disabled = !enabled;
      playBtn.disabled = !enabled;
      wildBtn.disabled = !enabled;
      passBtn.disabled = !enabled;
    },
    setWild(state) {
      wildBtn.textContent = state.wildLeft > 0
        ? (state.wildArmed ? 'WILD ARMED ✓' : 'WILD LETTER')
        : 'WILD USED';
      wildBtn.classList.toggle('wild-armed', state.wildArmed);
      wildBtn.disabled = state.wildLeft <= 0;
    },
    setSound(muted) {
      soundBtn.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
    },
  };
}
