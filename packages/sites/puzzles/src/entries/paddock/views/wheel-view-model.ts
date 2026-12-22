// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One turn of the wheel, as the browser reports it: a `WheelEvent`'s own values. */
export interface WheelTurn {
    readonly deltaX: number;
    readonly deltaY: number;
    /** 0 for pixels, 1 for lines and 2 for pages. */
    readonly deltaMode: number;
    /** Whether Ctrl, or Cmd on a Mac, was held. A touchpad's pinch comes as the wheel with Ctrl held, too. */
    readonly isZoomKeyHeld: boolean;
    /**
     * The older, non-standard measure of the turn, in 120ths of a notch, if
     * the browser gives one. A mouse wheel turns a whole notch at a time.
     */
    readonly wheelDeltaY: number | undefined;
    /** When the browser saw the turn, in ms, from the event's `timeStamp`. */
    readonly timeMs: number;
}

/** What a turn of the wheel does: zooms by `factor`, above 1 closer in, or moves the paddock by (`deltaX`, `deltaY`) pixels. */
export type WheelAction = { readonly kind: 'zoom'; readonly factor: number } | { readonly kind: 'pan'; readonly deltaX: number; readonly deltaY: number };

/**
 * Tells a mouse's wheel from a touchpad, which the browser reports as the
 * wheel too, and says what each turn does. A mouse's wheel zooms, a
 * touchpad's two-finger scroll moves the paddock, and a pinch, on a touchpad
 * or as the wheel with Ctrl held, zooms.
 *
 * No browser says which it is, so this goes by signs. A wheel that counts in
 * lines is a mouse, and so is one that turns a whole notch at a time. A
 * scroll that goes sideways at all is a touchpad. A touchpad sends a stream
 * of turns, and once a stream has looked like a touchpad, it stays one until
 * it pauses, so a turn that happens to look like a notch doesn't zoom in the
 * middle of a scroll. A free-spinning mouse wheel that reports small, smooth
 * turns is taken for a touchpad, so it moves the paddock.
 */
export interface WheelViewModel {
    readTurn: (turn: WheelTurn) => WheelAction;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the wheel, with no stream of turns seen yet. */
export function createWheelViewModel(): WheelViewModel {
    // When the last turn came, and whether the stream it was part of was a touchpad's
    let lastTurnMs = -Infinity;
    let isTouchpadStream = false;

    return {
        readTurn(turn) {
            const isNewStream = turn.timeMs - lastTurnMs > STREAM_GAP_MS;
            lastTurnMs = turn.timeMs;
            const pixels = toPixels(turn.deltaMode);
            if (turn.isZoomKeyHeld) {
                // A touchpad's pinch comes in many small turns, and a wheel's notch with Ctrl held in one big one, so each turn zooms only so far
                return { kind: 'zoom', factor: clampZoom(Math.exp(-turn.deltaY * pixels * ZOOM_PER_PINCH_PIXEL)) };
            }
            if (isNewStream) isTouchpadStream = false;
            if (!isTouchpadStream && isLikeMouse(turn)) {
                const notches = turn.deltaY / (turn.deltaMode === 1 ? LINES_PER_NOTCH : turn.deltaMode === 2 ? 1 : PIXELS_PER_NOTCH);
                return { kind: 'zoom', factor: clampZoom(ZOOM_PER_NOTCH ** -notches) };
            }
            isTouchpadStream = true;
            return { kind: 'pan', deltaX: -turn.deltaX * pixels, deltaY: -turn.deltaY * pixels };
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The longest pause between two turns of one stream, in ms. A touchpad sends a turn every frame or so while a finger moves. */
const STREAM_GAP_MS = 200;

/** How many pixels a line is, and a page, for a wheel that counts in them. */
const PIXELS_PER_LINE = 16;
const PIXELS_PER_PAGE = 400;

/**
 * How far a notch of a mouse's wheel turns, in pixels or lines, as most
 * browsers report it, and how much a notch zooms. Then how much each pixel of a pinch
 * zooms, as a power of e, and the most one turn zooms, either way.
 */
const PIXELS_PER_NOTCH = 100;
const LINES_PER_NOTCH = 3;
const ZOOM_PER_NOTCH = 1.2;
const ZOOM_PER_PINCH_PIXEL = 0.012;
const MOST_ZOOM_A_TURN = 1.25;

/** A mouse's notch, in the older measure. */
const NOTCH = 120;

function toPixels(deltaMode: number): number {
    return deltaMode === 1 ? PIXELS_PER_LINE : deltaMode === 2 ? PIXELS_PER_PAGE : 1;
}

function clampZoom(factor: number): number {
    return Math.min(MOST_ZOOM_A_TURN, Math.max(1 / MOST_ZOOM_A_TURN, factor));
}

/** Whether a turn looks like a mouse's wheel: counted in lines or pages, or a whole notch, and straight up or down. */
function isLikeMouse(turn: WheelTurn): boolean {
    if (turn.deltaMode !== 0) return true;
    if (turn.deltaX !== 0 || turn.deltaY === 0) return false;
    if (turn.wheelDeltaY !== undefined && turn.wheelDeltaY !== 0) return turn.wheelDeltaY % NOTCH === 0;
    // Without the older measure, a mouse's notch is big and whole
    return Number.isInteger(turn.deltaY) && Math.abs(turn.deltaY) >= PIXELS_PER_NOTCH / 2;
}
