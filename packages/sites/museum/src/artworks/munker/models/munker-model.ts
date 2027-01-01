import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const BALL_COUNT = 6;
/** How big a ball is, in heights of the picture. */
export const BALL_RADIUS = 0.078;

/**
 * Balls of one colour that drift to and fro behind coloured stripes, each at
 * a height of its own. The visitor can move one. Once they let go, it drifts
 * back to its own height.
 */
export interface MunkerModel {
    /** Whether some of the stripes pass in front of the balls. */
    areStripesInFront: boolean;
    /** How many stripes of each colour there are. */
    stripeCount: number;
    /** How fast the balls drift, where 1 is their usual speed. At 0 they stay still. */
    speed: number;
    /** Where each ball's middle is, as x, y and an unused 0, one after another. They're in heights of the picture, from its top left corner. */
    readonly balls: Float32Array;
    /** Holds the ball at a place. It returns whether there's one there. */
    readonly holdBallAt: (x: number, y: number) => boolean;
    readonly moveBy: (x: number, y: number) => void;
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MunkerModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMunkerModel({ random }: MunkerModelOptions): MunkerModel {
    const balls = new Float32Array(BALL_COUNT * 3);
    /** How far each ball drifts in a millisecond, to the right, or to the left for less than 0. */
    const drifts = new Float32Array(BALL_COUNT);
    let heldBall: number | undefined;
    for (let i = 0; i < BALL_COUNT; i++) {
        // Two in each third of the picture
        balls[i * 3] = (((i * 2) % 3) + random.between(0.35, 0.65)) / 3;
        balls[i * 3 + 1] = findLane(i);
        drifts[i] = (i % 2 === 0 ? 1 : -1) * random.between(LEAST_DRIFT, MOST_DRIFT);
    }

    const model: MunkerModel = {
        areStripesInFront: true,
        stripeCount: 30,
        speed: 1,
        balls,

        holdBallAt(x, y) {
            heldBall = undefined;
            // The last one is drawn on top
            for (let i = 0; i < BALL_COUNT; i++) {
                if (Math.hypot(balls[i * 3] - x, balls[i * 3 + 1] - y) < BALL_RADIUS * 1.15) heldBall = i;
            }
            return heldBall !== undefined;
        },

        moveBy(x, y) {
            if (heldBall === undefined) return;
            balls[heldBall * 3] = keepInside(balls[heldBall * 3] + x);
            balls[heldBall * 3 + 1] = keepInside(balls[heldBall * 3 + 1] + y);
        },

        release() {
            heldBall = undefined;
        },

        update(deltaMs) {
            const share = 1 - Math.exp(-deltaMs / RETURN_MS);
            for (let i = 0; i < BALL_COUNT; i++) {
                if (i === heldBall) continue;
                const x = balls[i * 3] + drifts[i] * deltaMs * model.speed;
                balls[i * 3] = keepInside(x);
                if (x < BALL_RADIUS) drifts[i] = Math.abs(drifts[i]);
                if (x > 1 - BALL_RADIUS) drifts[i] = -Math.abs(drifts[i]);
                balls[i * 3 + 1] += (findLane(i) - balls[i * 3 + 1]) * share;
            }
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** In heights of the picture a millisecond. */
const LEAST_DRIFT = 0.00002;
const MOST_DRIFT = 0.00004;
const RETURN_MS = 1200;

/** Returns how far down the picture a ball drifts. */
function findLane(ball: number): number {
    return (ball + 0.5) / BALL_COUNT;
}

function keepInside(at: number): number {
    return Math.max(BALL_RADIUS, Math.min(1 - BALL_RADIUS, at));
}
