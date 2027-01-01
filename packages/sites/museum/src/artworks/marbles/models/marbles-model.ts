// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const BRIDGE_COUNT = 8;
/** How long a marble takes to roll from one bridge to the next, and to fall through an open one. */
export const ROLL_MS = 340;
export const FALL_MS = 420;

/** A marble on its way. */
export interface Marble {
    /** Its place in the order that they were dropped. */
    readonly number: number;
    /** The bridge that it's rolling to, or falling through, counting from the right. */
    readonly bridge: number;
    readonly isFalling: boolean;
    /** How far along it is, from 0 to 1, in rolling to the bridge or in falling. */
    readonly progress: number;
}

/**
 * A board that counts marbles in binary. They roll along a track with eight
 * bridges in it. An open bridge lets a marble fall through, which shuts it.
 * A shut one carries the marble across, which opens it.
 */
export interface MarblesModel {
    /** The marbles that are on their way, the first one dropped first. */
    readonly marbles: readonly Marble[];
    /** Whether each bridge is shut, from the right, where the marbles come in. */
    readonly isShut: readonly boolean[];
    /** The number that the bridges make, with a shut one as a 1 and an open one as a 0. */
    readonly total: number;
    /** How many marbles drop in a second, by themselves. */
    dropsPerSecond: number;
    /** Drops another marble, unless one has only just dropped. */
    readonly drop: () => void;
    /** Clears the track, and sets the bridges to a number. */
    readonly startFrom: (total: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MarblesModelOptions {
    readonly total: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMarblesModel(options: MarblesModelOptions): MarblesModel {
    const marbles: MovingMarble[] = [];
    const isShut = Array.from({ length: BRIDGE_COUNT }, () => false);
    let dropsPerSecond = USUAL_DROPS_PER_SECOND;
    let dropCount = 0;
    /** How much of the wait for the next marble is over, as a share of it. */
    let due = 0;
    let sinceDropMs = Infinity;
    startFrom(options.total);

    return {
        marbles,
        isShut,
        drop,
        startFrom,
        get total() {
            let sum = 0;
            for (let i = 0; i < BRIDGE_COUNT; i++) if (isShut[i]) sum += 1 << i;
            return sum;
        },
        get dropsPerSecond() {
            return dropsPerSecond;
        },
        set dropsPerSecond(value) {
            dropsPerSecond = value;
        },

        update(deltaMs) {
            sinceDropMs += deltaMs;
            for (let i = marbles.length - 1; i >= 0; i--) if (moveMarble(marbles[i], deltaMs)) marbles.splice(i, 1);
            due += (deltaMs / 1000) * dropsPerSecond;
            if (due >= 1) drop();
        },
    };

    function startFrom(total: number): void {
        marbles.length = 0;
        for (let i = 0; i < BRIDGE_COUNT; i++) isShut[i] = ((total >> i) & 1) === 1;
        due = 0;
    }

    function drop(): void {
        if (sinceDropMs < LEAST_GAP_MS) return;
        marbles.push({ number: dropCount, bridge: 0, isFalling: false, progress: 0 });
        dropCount++;
        sinceDropMs = 0;
        due = 0;
    }

    /** Moves a marble along. Returns whether it has fallen all the way. */
    function moveMarble(marble: MovingMarble, deltaMs: number): boolean {
        marble.progress += deltaMs / (marble.isFalling ? FALL_MS : ROLL_MS);
        while (marble.progress >= 1) {
            if (marble.isFalling) return true;
            const { bridge } = marble;
            // Past the last bridge, the track ends
            const isCarried = bridge < BRIDGE_COUNT && isShut[bridge];
            if (bridge < BRIDGE_COUNT) isShut[bridge] = !isShut[bridge];
            if (isCarried) {
                marble.progress--;
                marble.bridge++;
            }
            else {
                marble.progress = ((marble.progress - 1) * ROLL_MS) / FALL_MS;
                marble.isFalling = true;
            }
        }
        return false;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type MovingMarble = { -readonly [Key in keyof Marble]: Marble[Key] };

const USUAL_DROPS_PER_SECOND = 0.7;
/** The least time between two marbles, so that they never touch. */
const LEAST_GAP_MS = 150;
