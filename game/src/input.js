// Keyboard and pointer input in one queue: the letters to place, backspace, enter, and the one-shot
// actions (start, pause, help). The queue is drained once a frame, so a press between two frames is
// never lost and never counted twice; pointer presses arrive raw and the caller maps them to the
// field, where the rack decides whether a tile was hit.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HELP = 4;

/** Letter keys are read by code, so the keyboard layout never changes which letter is typed. */
const LETTER_KEY = /^Key[A-Z]$/;
const RESERVED = new Set(['KeyH', 'KeyP']);

export function createInput(target) {
  const events = [];

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (LETTER_KEY.test(event.code) && !RESERVED.has(event.code)) {
      events.push({ kind: 'letter', value: event.code.slice(3) });
      event.preventDefault();
      return;
    }
    switch (event.code) {
      case 'Backspace':
        events.push({ kind: 'back' });
        break;
      case 'Enter':
        events.push({ kind: 'enter' });
        break;
      case 'Space':
        if (!event.repeat) events.push({ kind: 'action', value: ACTION_CONFIRM });
        break;
      case 'KeyH':
        if (!event.repeat) events.push({ kind: 'action', value: ACTION_HELP });
        break;
      case 'KeyP':
      case 'Escape':
        if (!event.repeat) events.push({ kind: 'action', value: ACTION_PAUSE });
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  target.addEventListener('pointerdown', (event) => {
    events.push({ kind: 'click', x: event.clientX, y: event.clientY });
  });

  return {
    /** The events since the last call, oldest first. */
    take() {
      const taken = events.slice();
      events.length = 0;
      return taken;
    },
  };
}
