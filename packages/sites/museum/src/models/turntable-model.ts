// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A turntable with a sculpture on it that's worth a look from four sides, a
 * quarter of a turn apart. It turns slowly by itself, and lingers at each
 * side. The visitor can hold it, and turn it by hand. Once they've left it
 * alone for a while (`REST_MS`), it goes on by itself.
 */
export interface TurntableModel {
    /** How far it has turned, in radians, counterclockwise as seen from above. It starts from one of the four sides, at 0. */
    readonly turn: number;
    /** Whether the visitor has ever turned it. */
    readonly hasBeenTurned: boolean;
    /** Whether the visitor holds it, which keeps it from turning by itself. */
    isHeld: boolean;
    /** Turns it by hand, by `radians`, while the visitor holds it. */
    readonly turnBy: (radians: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a turntable that turns by itself. */
export function createTurntableModel(): TurntableModel {
    let turn = 0;
    let isHeld = false;
    let hasBeenTurned = false;
    /** How long it still waits before it turns by itself. */
    let restMs = 0;

    return {
        get turn() {
            return turn;
        },
        get hasBeenTurned() {
            return hasBeenTurned;
        },
        get isHeld() {
            return isHeld;
        },
        set isHeld(value) {
            isHeld = value;
            restMs = REST_MS;
        },

        turnBy(radians) {
            if (!isHeld || radians === 0) return;
            hasBeenTurned = true;
            turn = wrap(turn + radians);
        },

        update(deltaMs) {
            if (isHeld) return;
            const turningMs = Math.max(0, deltaMs - restMs);
            restMs = Math.max(0, restMs - deltaMs);
            // This is 0 at each of the four sides, and 1 halfway between them
            const farFromSide = Math.sin(2 * turn) ** 2;
            turn = wrap(turn + TOP_SPEED * (SLOWEST + (1 - SLOWEST) * farFromSide) * turningMs);
        },
    };
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How long it stays where the visitor left it, before it goes on by itself. */
export const REST_MS = 8000;
/** How long it takes to go from one side to the next by itself. */
export const QUARTER_TURN_MS = 12_000;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How fast it goes as it passes one of the four sides, as a share of its top speed. */
const SLOWEST = 0.06;
/** Its top speed, in radians a millisecond, for which a quarter of a turn takes `QUARTER_TURN_MS`. */
const TOP_SPEED = Math.PI / 2 / (QUARTER_TURN_MS * Math.sqrt(SLOWEST));

/** Keeps a turn from 0 up to a whole one. */
function wrap(radians: number): number {
    const whole = 2 * Math.PI;
    return ((radians % whole) + whole) % whole;
}
