// Drawing only: the round's state in, pixels out. The fixed 1280x800 field is scaled to fit the
// window and centred, and flat shapes plus canvas text paint the vault door and its dial, the word
// being spelled with each letter's weight, the running-total bar, the rack of tiles and every
// verdict. Nothing here reads the rules: it paints the state the rules keep.
import { FONT, FIELD, LIVES, MIN_WORD, PALETTE, SAFE_SECONDS, SAFES_TO_WIN } from './config.js';
import {
  BAR, DIAL, HINT_BASELINE, HUD_HEIGHT, TOTAL_BASELINE, VAULT, VERDICT_BASELINE,
  WEIGHT_BASELINE, WORD_BASELINE, rackTileRect,
} from './layout.js';
import { RESULT_WIN, VERDICT_EXACT, VERDICT_OVER, VERDICT_SHORT, VERDICT_TIMEOUT, VERDICT_TINY, VERDICT_UNKNOWN } from './rules.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** The one line that names the twist, shown on the title screen and at the top of the how-to panel. */
export const TWIST = 'Letters carry weight: spell a word that adds up to exactly the number on the safe.';

const HINT = 'Type a word  ·  Backspace take back  ·  Enter try it  ·  Click a tile  ·  H help';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size, weight) {
    const key = `${weight} ${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align = 'left', weight = 700) {
    context.font = font(size, weight);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  /** Which of the three colours the running total has earned. */
  function totalColor(state) {
    if (state.total === state.target) return PALETTE.good;
    return state.total > state.target ? PALETTE.bad : PALETTE.accent;
  }

  function mmss(seconds) {
    const whole = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  }

  // ---- the game board -------------------------------------------------------------------------

  function drawVault(state) {
    roundRect(VAULT.x, VAULT.y, VAULT.width, VAULT.height, VAULT.radius);
    context.fillStyle = PALETTE.steel;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = PALETTE.steelLight;
    context.stroke();

    const bolts = [
      [VAULT.x + 30, VAULT.y + 30], [VAULT.x + VAULT.width - 30, VAULT.y + 30],
      [VAULT.x + 30, VAULT.y + VAULT.height - 30], [VAULT.x + VAULT.width - 30, VAULT.y + VAULT.height - 30],
    ];
    context.fillStyle = PALETTE.steelLight;
    for (const [bx, by] of bolts) {
      context.beginPath();
      context.arc(bx, by, 9, 0, Math.PI * 2);
      context.fill();
    }

    context.beginPath();
    context.arc(DIAL.cx, DIAL.cy, DIAL.r, 0, Math.PI * 2);
    context.fillStyle = PALETTE.dial;
    context.fill();
    context.lineWidth = 10;
    context.strokeStyle = PALETTE.dialRing;
    context.stroke();

    context.beginPath();
    context.arc(DIAL.cx, DIAL.cy, DIAL.r - 22, 0, Math.PI * 2);
    context.fillStyle = PALETTE.plate;
    context.fill();

    // The time left, as a ring around the dial: full and green at the start, red as it empties.
    const left = Math.max(0, Math.min(1, state.seconds / SAFE_SECONDS));
    context.beginPath();
    context.arc(DIAL.cx, DIAL.cy, DIAL.r + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    context.lineWidth = 9;
    context.strokeStyle = left > 0.45 ? PALETTE.good : left > 0.2 ? PALETTE.warn : PALETTE.bad;
    context.lineCap = 'round';
    context.stroke();
    context.lineCap = 'butt';

    text('TARGET', DIAL.cx, DIAL.cy - 44, 24, PALETTE.muted, 'center', 800);
    text(String(state.target), DIAL.cx, DIAL.cy + 40, 96, PALETTE.accent, 'center', 900);
  }

  function drawWord(state) {
    if (state.word.length === 0) {
      text('TYPE A WORD FROM THE RACK', FIELD.width / 2, WORD_BASELINE, 26, PALETTE.muted, 'center', 700);
      return;
    }
    const cell = 54;
    const gap = 6;
    const width = state.word.length * cell + (state.word.length - 1) * gap;
    let x = (FIELD.width - width) / 2;
    const color = totalColor(state);
    for (const letter of state.word) {
      text(letter, x + cell / 2, WORD_BASELINE, 56, PALETTE.text, 'center', 900);
      x += cell + gap;
    }
    x = (FIELD.width - width) / 2;
    for (const index of state.placed) {
      text(String(state.tiles[index].weight), x + cell / 2, WEIGHT_BASELINE, 22, color, 'center', 800);
      x += cell + gap;
    }
  }

  function drawTotal(state) {
    text('RUNNING TOTAL', BAR.x, TOTAL_BASELINE, 20, PALETTE.muted, 'left', 700);
    text(`${state.total} / ${state.target}`, BAR.x + BAR.width, TOTAL_BASELINE, 26, totalColor(state), 'right', 900);

    roundRect(BAR.x, BAR.y, BAR.width, BAR.height, BAR.height / 2);
    context.fillStyle = PALETTE.steel;
    context.fill();

    const fraction = Math.max(0, Math.min(1, state.total / state.target));
    if (fraction > 0) {
      roundRect(BAR.x, BAR.y, Math.max(BAR.height, BAR.width * fraction), BAR.height, BAR.height / 2);
      context.fillStyle = totalColor(state);
      context.fill();
    }
  }

  function drawTile(rect, tile, used) {
    const size = rect.size;
    roundRect(rect.x, rect.y + 8, size, size, 16);
    context.fillStyle = used ? PALETTE.tileUsedEdge : PALETTE.tileEdge;
    context.fill();
    roundRect(rect.x, rect.y, size, size, 16);
    context.fillStyle = used ? PALETTE.tileUsed : PALETTE.tileFace;
    context.fill();
    if (used) {
      context.lineWidth = 4;
      context.strokeStyle = PALETTE.good;
      context.stroke();
    }
    text(tile.letter, rect.x + size / 2, rect.y + size * 0.56, 50, PALETTE.tileText, 'center', 900);
    text(String(tile.weight), rect.x + size / 2, rect.y + size * 0.9, 22, used ? '#6d5312' : '#8c8069', 'center', 800);
  }

  function drawRack(state) {
    for (let index = 0; index < state.tiles.length; index += 1) {
      const used = state.placed.includes(index);
      const rect = rackTileRect(index, used);
      drawTile({ x: rect.x, y: rect.y, size: rect.size }, state.tiles[index], used);
    }
  }

  function verdictLines(state) {
    switch (state.verdict) {
      case VERDICT_EXACT:
        return { main: 'EXACT!', sub: `+${state.gain}  ·  SAFE OPEN`, color: PALETTE.good };
      case VERDICT_OVER:
        return { main: `OVER BY ${state.total - state.target}`, sub: 'A LIFE GONE', color: PALETTE.bad };
      case VERDICT_TIMEOUT:
        return { main: 'TIME UP', sub: 'A LIFE GONE', color: PALETTE.bad };
      case VERDICT_SHORT:
        return { main: `SHORT BY ${state.target - state.total}`, sub: 'KEEP ADDING LETTERS', color: PALETTE.warn };
      case VERDICT_UNKNOWN:
        return { main: 'NOT A WORD', sub: 'TRY A REAL ONE', color: PALETTE.bad };
      case VERDICT_TINY:
        return { main: 'TOO SHORT', sub: `AT LEAST ${MIN_WORD} LETTERS`, color: PALETTE.warn };
      default:
        return null;
    }
  }

  function drawVerdict(state) {
    const info = verdictLines(state);
    if (info === null) {
      text(HINT, FIELD.width / 2, HINT_BASELINE, 17, PALETTE.muted, 'center', 600);
      return;
    }
    text(info.main, FIELD.width / 2, VERDICT_BASELINE, 40, info.color, 'center', 900);
    text(info.sub, FIELD.width / 2, VERDICT_BASELINE + 30, 18, PALETTE.muted, 'center', 700);
  }

  function drawLives(count) {
    const startX = 580;
    for (let index = 0; index < LIVES; index += 1) {
      const cx = startX + index * 30;
      const cy = 36;
      context.beginPath();
      context.moveTo(cx, cy - 13);
      context.lineTo(cx + 11, cy);
      context.lineTo(cx, cy + 13);
      context.lineTo(cx - 11, cy);
      context.closePath();
      context.fillStyle = index < count ? PALETTE.accent : PALETTE.steelLight;
      context.fill();
    }
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.steel;
    context.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
    context.fillStyle = PALETTE.accent;
    context.fillRect(0, HUD_HEIGHT - 3, FIELD.width, 3);

    text('EXACT CHANGE', 28, 47, 24, PALETTE.accent, 'left', 900);
    text(`SAFE ${Math.min(state.safes + 1, SAFES_TO_WIN)} / ${SAFES_TO_WIN}`, 372, 46, 22, PALETTE.text, 'left', 700);
    drawLives(state.lives);
    text(`TIME ${mmss(state.seconds)}`, 812, 46, 24, state.seconds <= 5 ? PALETTE.bad : PALETTE.text, 'left', 800);
    text(`SCORE ${state.score}`, 1252, 46, 24, PALETTE.text, 'right', 900);
  }

  function drawPlay(state) {
    drawHud(state);
    drawVault(state);
    drawWord(state);
    drawTotal(state);
    drawRack(state);
    drawVerdict(state);
  }

  // ---- the title, the how-to panel and the end screen -----------------------------------------

  function drawMiniTiles(letters, weights, top, size, gap) {
    const width = letters.length * size + (letters.length - 1) * gap;
    let x = (FIELD.width - width) / 2;
    for (let index = 0; index < letters.length; index += 1) {
      roundRect(x, top + 6, size, size, 12);
      context.fillStyle = PALETTE.tileEdge;
      context.fill();
      roundRect(x, top, size, size, 12);
      context.fillStyle = PALETTE.tileFace;
      context.fill();
      text(letters[index], x + size / 2, top + size * 0.58, size * 0.52, PALETTE.tileText, 'center', 900);
      text(String(weights[index]), x + size / 2, top + size * 0.9, 18, '#8c8069', 'center', 800);
      x += size + gap;
    }
  }

  function drawTitle(best) {
    text('EXACT CHANGE', FIELD.width / 2, 158, 76, PALETTE.accent, 'center', 900);
    text(TWIST, FIELD.width / 2, 208, 24, PALETTE.text, 'center', 600);

    context.beginPath();
    context.arc(FIELD.width / 2, 322, 62, 0, Math.PI * 2);
    context.fillStyle = PALETTE.dial;
    context.fill();
    context.lineWidth = 9;
    context.strokeStyle = PALETTE.dialRing;
    context.stroke();
    context.beginPath();
    context.arc(FIELD.width / 2, 322, 44, 0, Math.PI * 2);
    context.fillStyle = PALETTE.plate;
    context.fill();
    text('27', FIELD.width / 2, 340, 54, PALETTE.accent, 'center', 900);

    drawMiniTiles(['E', 'X', 'A', 'C', 'T'], [4, 9, 5, 5, 4], 410, 66, 8);

    text('PRESS SPACE TO PLAY', FIELD.width / 2, 560, 30, PALETTE.good, 'center', 900);
    text('H — HOW TO PLAY', FIELD.width / 2, 602, 21, PALETTE.muted, 'center', 700);
    text(`BEST ${best}`, FIELD.width / 2, 642, 21, PALETTE.muted, 'center', 700);
    text('An original word game about weighty letters.', FIELD.width / 2, 748, 18, PALETTE.steelLight, 'center', 600);
  }

  function drawHowTo() {
    roundRect(140, 48, 1000, 704, 20);
    context.fillStyle = PALETTE.plate;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = PALETTE.steelLight;
    context.stroke();

    text('HOW TO PLAY', FIELD.width / 2, 120, 46, PALETTE.accent, 'center', 900);

    roundRect(180, 150, 920, 80, 14);
    context.fillStyle = PALETTE.steel;
    context.fill();
    text('THE TWIST', 200, 178, 16, PALETTE.accent, 'left', 900);
    text(TWIST, 200, 212, 22, PALETTE.text, 'left', 700);

    text('RULES', 206, 278, 20, PALETTE.accent, 'left', 900);
    const rules = [
      'The rack holds seven tiles, and every letter carries a weight from 1 to 9.',
      'Type a word and watch the RUNNING TOTAL: each letter adds its weight.',
      'Land it exactly on the TARGET and the safe opens for points and a time bonus.',
      'Tip over the target, or let the clock run out, and you lose a life.',
      'Open 5 safes to crack the vault. Lose all 3 lives and you are busted.',
    ];
    for (let index = 0; index < rules.length; index += 1) {
      text(rules[index], 206, 318 + index * 40, 25, PALETTE.text, 'left', 600);
    }

    text('CONTROLS', 206, 524, 20, PALETTE.accent, 'left', 900);
    const controls = [
      ['Type letters', 'spell a word from the rack'],
      ['Backspace', 'take back a letter'],
      ['Enter', 'try the word'],
      ['Click a tile or the total', 'add a letter  ·  try the word'],
      ['P / Esc', 'pause   ·   H   this help'],
    ];
    for (let index = 0; index < controls.length; index += 1) {
      const y = 562 + index * 34;
      text(controls[index][0], 206, y, 23, PALETTE.accent, 'left', 800);
      text(controls[index][1], 486, y, 23, PALETTE.text, 'left', 600);
    }

    text('PRESS SPACE TO PLAY  ·  H TO CLOSE', FIELD.width / 2, 732, 22, PALETTE.good, 'center', 900);
  }

  function drawOver(state, best) {
    const won = state.result === RESULT_WIN;
    text(won ? 'VAULT CRACKED' : 'BUSTED', FIELD.width / 2, 236, 84, won ? PALETTE.good : PALETTE.bad, 'center', 900);
    text(won ? 'You opened every safe in the vault.' : 'You ran out of lives.', FIELD.width / 2, 288, 26, PALETTE.text, 'center', 600);

    roundRect(400, 366, 480, 232, 16);
    context.fillStyle = PALETTE.steel;
    context.fill();
    const rows = [
      ['SAFES OPENED', `${state.safes} / ${SAFES_TO_WIN}`, PALETTE.text, 30],
      ['FINAL SCORE', String(state.score), PALETTE.accent, 44],
      ['BEST SCORE', String(best), PALETTE.muted, 30],
    ];
    let y = 424;
    for (const [label, value, color, size] of rows) {
      text(label, 432, y, 20, PALETTE.muted, 'left', 700);
      text(value, 848, y, size, color, 'right', 900);
      y += 72;
    }

    text('PRESS SPACE TO PLAY AGAIN', FIELD.width / 2, 668, 28, PALETTE.good, 'center', 900);
    text('H — HOW TO PLAY', FIELD.width / 2, 712, 21, PALETTE.muted, 'center', 700);
  }

  // ---- one frame ------------------------------------------------------------------------------

  /** The two overlays that sit over play: the help panel, and the paused pause card. */
  function drawOverlay(kind) {
    if (kind === 'help') {
      context.fillStyle = 'rgba(14,18,24,0.82)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawHowTo();
      return;
    }
    roundRect(360, 300, 560, 208, 18);
    context.fillStyle = PALETTE.plate;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = PALETTE.steelLight;
    context.stroke();
    text('PAUSED', FIELD.width / 2, 386, 56, PALETTE.accent, 'center', 900);
    text('Press P or Space to resume', FIELD.width / 2, 446, 24, PALETTE.text, 'center', 600);
  }

  function draw(state, screen, best, overlay = null) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    if (screen === SCREEN_PLAY) drawPlay(state);
    else if (screen === SCREEN_HOWTO) drawHowTo();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else drawTitle(best);

    if (overlay !== null) drawOverlay(overlay);
  }

  /** A window point in the field's own coordinates, for hit-testing the rack tiles. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
