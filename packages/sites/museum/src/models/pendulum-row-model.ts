// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A row of pendulums, each a little shorter than the last. They're let go
 * together, and each makes one more swing in a round (`ROUND_MS`) than the
 * one before it. So they fall out of step, and at the end of the round
 * they're together again. Each one sounds its own note as it passes the
 * bottom of its swing on the way out.
 */
export interface PendulumRowModel {
    /** How far each one is from hanging straight down, in radians, or less than 0 on the way out. The first in the list is the longest. */
    readonly angles: readonly number[];
    /** How many times each one has sounded its note. */
    readonly noteCounts: readonly number[];
    /** Whether the visitor has ever started them again. */
    readonly hasBeenStartedAgain: boolean;
    /** Brings them all back up, which takes a moment (`LIFT_MS`), and lets them go together. */
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the row, just as the pendulums are let go. */
export function createPendulumRowModel(): PendulumRowModel {
    const angles = SWINGS_PER_ROUND.map(() => START_ANGLE);
    const noteCounts = SWINGS_PER_ROUND.map(() => 0);
    /** Where each one was as the visitor started them again. */
    const liftedFrom = SWINGS_PER_ROUND.map(() => 0);
    let hasBeenStartedAgain = false;
    /** How long there is left of bringing them back up. */
    let liftMsLeft = 0;
    /** How far through the round they are. */
    let roundMs = 0;

    return {
        angles,
        noteCounts,
        get hasBeenStartedAgain() {
            return hasBeenStartedAgain;
        },
        startAgain() {
            hasBeenStartedAgain = true;
            liftMsLeft = LIFT_MS;
            for (let i = 0; i < angles.length; i++) liftedFrom[i] = angles[i];
        },
        update(deltaMs) {
            if (liftMsLeft > 0) {
                liftMsLeft = Math.max(0, liftMsLeft - deltaMs);
                const part = 1 - liftMsLeft / LIFT_MS;
                const share = part * part * (3 - 2 * part);
                for (let i = 0; i < angles.length; i++) angles[i] = liftedFrom[i] + (START_ANGLE - liftedFrom[i]) * share;
                roundMs = 0;
                return;
            }
            const nextMs = roundMs + deltaMs;
            for (let i = 0; i < angles.length; i++) {
                const swings = SWINGS_PER_ROUND[i] / ROUND_MS;
                // It passes the bottom, on the way out, a quarter of the way through each swing
                noteCounts[i] += Math.floor(nextMs * swings - 0.25) - Math.floor(roundMs * swings - 0.25);
                angles[i] = START_ANGLE * Math.cos(2 * Math.PI * nextMs * swings);
            }
            roundMs = nextMs % ROUND_MS;
        },
    };
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How long it is from one time that they're all together to the next. */
export const ROUND_MS = 60_000;
/** How many times each one swings there and back in a round. */
export const SWINGS_PER_ROUND: readonly number[] = [24, 25, 26, 27, 28, 29, 30, 31, 32, 33];
/** How far out they start. */
export const START_ANGLE = 0.3;
export const LIFT_MS = 900;

/** Returns how long a pendulum is, in metres, by how many times it swings in a round. */
export function findPendulumLength(swingsPerRound: number): number {
    const seconds = ROUND_MS / 1000 / swingsPerRound;
    return GRAVITY * (seconds / (2 * Math.PI)) ** 2;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const GRAVITY = 9.81;
