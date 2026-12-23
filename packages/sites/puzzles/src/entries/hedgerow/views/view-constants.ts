import { MARGIN, PAGE_WIDTH } from '../../../shared';

// The colours, text styles and calendar that every puzzle on the site shares
// are in its shared folder. These are Hedgerow's.

// ---------------------------------------------------------------------------
// The screen
// ---------------------------------------------------------------------------

/** The screen's size in pixels, every puzzle's: tall, to suit a phone held upright. The way in is laid out on it. */
export { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../../shared';

// ---------------------------------------------------------------------------
// The puzzle's screen
// ---------------------------------------------------------------------------

/** The bar along the top, with the way back and the puzzle's date and level. */
export const BACK_WIDTH = 128;
export const BAR_BUTTON_HEIGHT = 44;
export const BAR_Y = 18;

/** The window the field is seen through. A field bigger than it fits is zoomed and moved about in it. */
export const BOARD_X = MARGIN;
export const BOARD_Y = 76;
export const BOARD_WIDTH = PAGE_WIDTH;
export const BOARD_HEIGHT = 590;

/** The buttons under the field: undo, and how to play. */
export const BUTTON_Y = BOARD_Y + BOARD_HEIGHT + 12;
export const BUTTON_GAP = 8;
export const BUTTON_WIDTH = (PAGE_WIDTH - BUTTON_GAP) / 2;
export const BUTTON_HEIGHT = 48;

/**
 * A field that zooms has square buttons that zoom out and in at the right of
 * the row, so undo and how to play are narrower, to make room for them.
 */
export const ZOOM_BUTTON_SIZE = BUTTON_HEIGHT;
export const NARROW_BUTTON_WIDTH = (PAGE_WIDTH - BUTTON_GAP * 3 - ZOOM_BUTTON_SIZE * 2) / 2;
export const ZOOM_OUT_X = MARGIN + (NARROW_BUTTON_WIDTH + BUTTON_GAP) * 2;

/** The line of help along the bottom. */
export const HINT_Y = BUTTON_Y + BUTTON_HEIGHT + 22;

// ---------------------------------------------------------------------------
// The field
// ---------------------------------------------------------------------------

/**
 * How big a square is drawn before it is zoomed, in pixels. The board draws
 * at this size, and is scaled to the zoom. It is as big as a square is ever
 * shown, so the numbers stay sharp.
 */
export const DRAWN_SQUARE_SIZE = 64;

/**
 * The most a square is zoomed to, in pixels, which is big enough to drag
 * along a side with a finger, and the margin round the field in its
 * window.
 */
export const MOST_SQUARE_SIZE = 64;
export const BOARD_MARGIN = 14;

// ---------------------------------------------------------------------------
// The field's colours: an English meadow in early summer, soft and calm, so
// the eye rests while the mind works
// ---------------------------------------------------------------------------

/** The meadow's soft sage grass, the faint lines on it where hedge could run, and the edge of the grass, round the grid. */
export const GRASS_COLOR = 0xe3edd3;
export const GUIDE_COLOR = 0xcfdfbd;
export const GRASS_EDGE_COLOR = 0xaec596;
/** The grass of the squares your marks show are inside the field, a little darker. */
export const INSIDE_COLOR = 0xd2e2bc;
/** The daisies scattered in the grass: white petals round a yellow heart. They are faint, so they never crowd the numbers. */
export const DAISY_COLOR = 0xffffff;
export const DAISY_HEART_COLOR = 0xf2cf5b;
/** The posts, in a gentle moss brown. */
export const POST_COLOR = 0x766b55;
/** The hedge's leaves, and their deeper green edge. */
export const HEDGE_COLOR = 0x74ad5c;
export const HEDGE_EDGE_COLOR = 0x3e6b37;
/** A cross, a note that the hedge doesn't run along a side, in a faint sage. */
export const CROSS_COLOR = 0x9fb48a;
/** The numbers, in a deep moss ink, softer than black, and a number met, faded toward the grass. */
export const CLUE_COLOR = 0x34432f;
export const MET_CLUE_COLOR = 0x8fa37f;
/** The field inside the hedge once it is finished, a lush green, and the flowers that grow all over it, with their hearts. */
export const MEADOW_COLOR = 0x9fd47b;
export const FLOWER_COLORS: readonly number[] = [0xff7aa2, 0xffd94a, 0xb99cff, 0xffffff, 0xff9554, 0x7cc8ff, 0xf25c78];
export const FLOWER_HEART_COLOR = 0xf2b33d;
/** The blossom on the hedge once it is finished, hawthorn and wild rose. */
export const BLOSSOM_COLOR = 0xfffbf2;
export const ROSE_COLOR = 0xf4bfcd;
/** The green text of a field finished, that reads on paper. */
export const FINISHED_TEXT_COLOR = 0x4b8a3b;
