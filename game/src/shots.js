// The deterministic scenes behind ?shot=cover|howto|end, the three frames the screenshots are
// taken from. Each one stages a real state of the real game rather than a picture of one: the
// cover replays a whole safe through the ordinary rules and stops on the verdict it earns, the
// how-to is the panel the player reads, and the end screen is the game's own finished round.
import { SAFES_TO_WIN } from './config.js';
import { PHASE_OVER, RESULT_WIN } from './rules.js';
import { SCREEN_HOWTO, SCREEN_OVER, SCREEN_PLAY } from './render.js';

/** The cover's dressing: one safe already open, the round's score so far, and the clock at 11s. */
const COVER = { safes: 1, score: 640, seconds: 11 };
/** The end screen's finished score. */
const END = { score: 1480, seconds: 8, safes: SAFES_TO_WIN };

/** The longest word the rack's solutions hold, to fill the rack with a proper-looking word. */
function pickSolution(solutions) {
  let best = solutions.length > 0 ? solutions[0] : 'CAT';
  for (const word of solutions) {
    if (word.length > best.length || (word.length === best.length && word < best)) best = word;
  }
  return best;
}

/**
 * Set `round` to the named scene and return the screen to draw over it and the best score to show.
 * Anything other than 'howto' and 'end' is the cover.
 */
export function stageShot(name, round) {
  if (name === 'howto') return { screen: SCREEN_HOWTO, best: 0 };

  if (name === 'end') {
    round.start();
    const state = round.state;
    state.safes = END.safes;
    state.score = END.score;
    state.seconds = END.seconds;
    state.lives = 1;
    state.result = RESULT_WIN;
    state.phase = PHASE_OVER;
    return { screen: SCREEN_OVER, best: END.score };
  }

  // The cover: play one safe for real, hold the moment it is won, then dress the round's numbers.
  round.start();
  const state = round.state;
  state.seconds = COVER.seconds;
  const solution = pickSolution(state.solutions);
  for (const letter of solution) round.type(letter);
  round.submit();
  state.safes = COVER.safes;
  state.score = COVER.score;
  return { screen: SCREEN_PLAY, best: COVER.score };
}
