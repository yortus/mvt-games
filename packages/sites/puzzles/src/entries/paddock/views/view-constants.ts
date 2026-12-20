import { MARGIN, PAGE_WIDTH } from '../../../shared';

// The colours, text styles and calendar that every puzzle on the site shares
// are in its shared folder. These are Paddock's.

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

/** The window the paddock is seen through. A paddock bigger than it fits is zoomed and moved about in it. */
export const BOARD_X = MARGIN;
export const BOARD_Y = 76;
export const BOARD_WIDTH = PAGE_WIDTH;
export const BOARD_HEIGHT = 590;

/** The buttons in the window's lower right corner, which zoom in and out, and their gap from its edges. */
export const ZOOM_BUTTON_SIZE = 44;
export const ZOOM_BUTTON_GAP = 10;

/** The buttons under the paddock: undo, and how to play. */
export const BUTTON_Y = BOARD_Y + BOARD_HEIGHT + 12;
export const BUTTON_GAP = 8;
export const BUTTON_WIDTH = (PAGE_WIDTH - BUTTON_GAP) / 2;
export const BUTTON_HEIGHT = 48;

/** The line of help along the bottom. */
export const HINT_Y = BUTTON_Y + BUTTON_HEIGHT + 22;

// ---------------------------------------------------------------------------
// The paddock
// ---------------------------------------------------------------------------

/**
 * How big a square is drawn before it is zoomed, in pixels. The board draws
 * at this size, and is scaled to the zoom. It is as big as a square is ever
 * shown, so the numbers stay sharp.
 */
export const DRAWN_SQUARE_SIZE = 64;

/**
 * The most a square is zoomed to, in pixels, which is big enough to drag
 * along a side with a finger, and the margin round the paddock in its
 * window.
 */
export const MOST_SQUARE_SIZE = 64;
export const BOARD_MARGIN = 14;

// ---------------------------------------------------------------------------
// The paddock's colours: dry grass, weathered timber, and green pasture
// ---------------------------------------------------------------------------

/** The dry grass of the land round the paddock, and the faint lines on it where fence could run. */
export const GRASS_COLOR = 0xf0e9cf;
export const GUIDE_COLOR = 0xddd3ae;
/** The edge of the grass, round the grid. */
export const GRASS_EDGE_COLOR = 0xb9ab7c;
/** The posts, dark timber. */
export const POST_COLOR = 0x4b3a2a;
/** A fence's grey-brown timber, and its darker edge. */
export const FENCE_COLOR = 0x8a6a45;
export const FENCE_EDGE_COLOR = 0x4f3820;
/** A cross, a note that the fence doesn't run along a side, in a faded brown. */
export const CROSS_COLOR = 0xa8956a;
/** The pasture inside the fence, once it is finished, and the fence then, freshly painted white with a dark edge. */
export const PASTURE_COLOR = 0xa9d07f;
export const FINISHED_FENCE_COLOR = 0xfbf8ef;
/** The green text of a paddock finished, that reads on paper. */
export const FINISHED_TEXT_COLOR = 0x3f7d2b;
