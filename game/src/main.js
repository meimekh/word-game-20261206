// Boot and the one loop: the input queue is drained once a frame, the clock advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between four screens (title,
// how to play, play, over) with two overlays (paused, and the help panel shown over play), and
// only the play screen runs the clock.
//
// ?seed=N fixes the run of safes; ?shot=cover|howto|end (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createRound, PHASE_AIM } from './rules.js';
import { ACTION_CONFIRM, ACTION_HELP, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_HOWTO, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { BAR, tileIndexAt } from './layout.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const round = createRound(createRandom(seed));
const renderer = createRenderer(canvas);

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, round);
  let painted = 0;
  function paint() {
    renderer.draw(round.state, scene.screen, scene.best, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let overlay = null;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let shownSafes = 0;
  let shownLives = round.state.lives;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    round.start();
    shownSafes = 0;
    shownLives = round.state.lives;
    screen = SCREEN_PLAY;
    overlay = null;
    accumulator = 0;
    announce('Playing. Five safes to open, three lives.');
  }

  function finishRound() {
    const won = round.state.result === 'win';
    if (round.state.score > best) {
      best = round.state.score;
      saveBest(best);
    }
    screen = SCREEN_OVER;
    overlay = null;
    announce(won ? `Vault cracked. Score ${round.state.score}.` : `Busted. Score ${round.state.score}.`);
  }

  function handle(events) {
    for (const event of events) {
      if (event.kind === 'action') {
        if (event.value === ACTION_CONFIRM) {
          if (overlay !== null) overlay = null;
          else if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
          else if (screen === SCREEN_HOWTO) startGame();
          else if (screen === SCREEN_PLAY && round.state.phase === PHASE_AIM) round.submit();
        } else if (event.value === ACTION_HELP) {
          if (overlay !== null) overlay = null;
          else if (screen === SCREEN_PLAY) overlay = 'help';
          else if (screen === SCREEN_HOWTO) screen = SCREEN_TITLE;
          else screen = SCREEN_HOWTO;
        } else if (event.value === ACTION_PAUSE) {
          if (overlay !== null) overlay = null;
          else if (screen === SCREEN_PLAY) overlay = 'pause';
        }
        continue;
      }
      if (screen !== SCREEN_PLAY || overlay !== null) continue;
      if (event.kind === 'click') {
        const point = renderer.toField(event.x, event.y);
        const index = tileIndexAt(point.x, point.y);
        if (index >= 0) round.type(round.state.tiles[index].letter);
        else if (point.y >= BAR.y - 70 && point.y <= BAR.y + BAR.height + 24 && point.x >= BAR.x && point.x <= BAR.x + BAR.width) {
          if (round.state.phase === PHASE_AIM) round.submit();
        }
        continue;
      }
      if (round.state.phase !== PHASE_AIM) continue;
      if (event.kind === 'letter') round.type(event.value);
      else if (event.kind === 'back') round.back();
      else if (event.kind === 'enter') round.submit();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    handle(input.take());

    if (screen === SCREEN_PLAY && overlay === null) {
      while (accumulator >= STEP && screen === SCREEN_PLAY && round.state.result === null) {
        round.tick(STEP);
        accumulator -= STEP;
      }
      if (round.state.result !== null) finishRound();
    } else {
      accumulator = 0;
    }

    if (round.state.safes !== shownSafes) {
      shownSafes = round.state.safes;
      announce(`Safe ${shownSafes} open. Score ${round.state.score}.`);
    } else if (round.state.lives !== shownLives) {
      shownLives = round.state.lives;
      announce(shownLives === 1 ? 'One life left.' : `${shownLives} lives left.`);
    }

    renderer.draw(round.state, screen, best, overlay);
  }

  announce('Exact Change. Press Space to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
