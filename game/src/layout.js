// Where the play screen's pieces sit on the fixed 1280x800 field, so the renderer and the pointer
// input agree on the same rectangles: the vault dial's centre, the running-total bar, the rack's
// tile row and the verdict line.
import { FIELD, RACK_SIZE, TILE } from './config.js';

export const HUD_HEIGHT = 74;

/** The vault door and its dial, centred on the field. */
export const VAULT = { x: 404, y: 104, width: 472, height: 272, radius: 22 };
export const DIAL = { cx: FIELD.width / 2, cy: 240, r: 100 };

/** The word being spelled, and the bar that shows its running total against the target. */
export const WORD_BASELINE = 428;
export const WEIGHT_BASELINE = 454;
export const TOTAL_BASELINE = 496;
export const BAR = { x: 330, y: 504, width: FIELD.width - 660, height: 22 };

/** The rack of tiles, and the verdict line below it. */
export const RACK_TOP = 538;
export const VERDICT_BASELINE = 704;
export const HINT_BASELINE = 762;

/** The width of the whole row of rack tiles. */
export function rackWidth() {
  return RACK_SIZE * TILE.size + (RACK_SIZE - 1) * TILE.gap;
}

/** The rectangle of the rack's tile at `index`; a tile in play (`raised`) sits a little higher. */
export function rackTileRect(index, raised) {
  const left = (FIELD.width - rackWidth()) / 2;
  return {
    x: left + index * (TILE.size + TILE.gap),
    y: RACK_TOP - (raised ? 10 : 0),
    size: TILE.size,
  };
}

/** Which rack tile a field point lands on, or -1 for none (a little slack around each tile). */
export function tileIndexAt(fx, fy) {
  for (let index = 0; index < RACK_SIZE; index += 1) {
    const rect = rackTileRect(index, false);
    if (fx >= rect.x - 8 && fx <= rect.x + rect.size + 8 && fy >= rect.y - 18 && fy <= rect.y + rect.size + 8) return index;
  }
  return -1;
}
