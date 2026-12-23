import { MARGIN, PAGE_WIDTH } from '../../../shared';

// The colours, text styles and calendar that every puzzle on the site shares
// are in its shared folder. These are Archipelago's.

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

/** The window the sea is seen through. A sea bigger than it fits is zoomed and moved about in it. */
export const BOARD_X = MARGIN;
export const BOARD_Y = 76;
export const BOARD_WIDTH = PAGE_WIDTH;
export const BOARD_HEIGHT = 590;

/** The buttons under the sea: undo, and how to play. */
export const BUTTON_Y = BOARD_Y + BOARD_HEIGHT + 12;
export const BUTTON_GAP = 8;
export const BUTTON_WIDTH = (PAGE_WIDTH - BUTTON_GAP) / 2;
export const BUTTON_HEIGHT = 48;

/**
 * A sea that zooms has square buttons that zoom out and in at the right of
 * the row, so undo and how to play are narrower, to make room for them.
 */
export const ZOOM_BUTTON_SIZE = BUTTON_HEIGHT;
export const NARROW_BUTTON_WIDTH = (PAGE_WIDTH - BUTTON_GAP * 3 - ZOOM_BUTTON_SIZE * 2) / 2;
export const ZOOM_OUT_X = MARGIN + (NARROW_BUTTON_WIDTH + BUTTON_GAP) * 2;

/** The line of help along the bottom. */
export const HINT_Y = BUTTON_Y + BUTTON_HEIGHT + 22;

// ---------------------------------------------------------------------------
// The sea
// ---------------------------------------------------------------------------

/**
 * How big a square is drawn before it is zoomed, in pixels. Each place an
 * island could be is a square. The board draws at this size, and is scaled
 * to the zoom. It is as big as a square is ever shown, so the numbers stay
 * sharp.
 */
export const DRAWN_SQUARE_SIZE = 64;

/**
 * The most a square is zoomed to, in pixels, which is big enough to drag
 * from an island with a finger, and the margin round the sea in its window.
 */
export const MOST_SQUARE_SIZE = 64;
export const BOARD_MARGIN = 14;

// ---------------------------------------------------------------------------
// The sea's colours: a bright, clear tropical sea on a holiday's day, with
// sandy beaches and jungle, so the eye rests while the mind works
// ---------------------------------------------------------------------------

/** The sea, the ripples on it, the faint dots where an island could be, and its deeper edge. */
export const SEA_COLOR = 0x2ec2d6;
export const RIPPLE_COLOR = 0xb8f1f5;
export const GUIDE_COLOR = 0x78dbe6;
export const SEA_EDGE_COLOR = 0x1597b4;
/** The turquoise shallows round each island, its bright sandy beach, and the deep green jungle in its middle. */
export const SHALLOWS_COLOR = 0x74e4dc;
export const SAND_COLOR = 0xfff0c0;
export const JUNGLE_COLOR = 0x1c6b3a;
/** The roads that are the bridges, their pale kerbs, and the dashed line down their middles. */
export const ROAD_COLOR = 0x5a636e;
export const KERB_COLOR = 0xf2eee3;
export const ROAD_LINE_COLOR = 0xffffff;
/** The numbers, pale on the jungle, a number met, faded into it, and a number broken, in a red bright enough to read on it. */
export const CLUE_COLOR = 0xfffbea;
export const MET_CLUE_COLOR = 0x9fcfa9;
export const BROKEN_CLUE_COLOR = 0xff8a80;
/** The bright colours the cars come in, once every island is joined. */
export const CAR_COLORS: readonly number[] = [0xff4757, 0xffd32a, 0x3c9cff, 0xff6bb5, 0xff9f1a, 0xa55eea, 0x2ed573, 0xffffff];
/** The ring round the island a drag is at. */
export const HELD_COLOR = 0xffffff;
/** The text of a sea finished, in a deep sea blue that reads on paper. */
export const FINISHED_TEXT_COLOR = 0x13809a;
