import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many times the flake adds a triangle to every side. */
export const MAX_STEPS = 6;
/** The first triangle, and three more for every one of its sides at each step, four times as many each time. */
export const TRIANGLE_COUNT = findStepStart(MAX_STEPS + 1);
/** How tall each new triangle is, where 1 has three equal sides. */
export const MIN_SHARPNESS = 0.35;
export const MAX_SHARPNESS = 1.25;

/**
 * A Koch snowflake that grows a step at a time. At each step, a new triangle
 * rises from the middle of every side. After the last step it rests, melts
 * back to its first triangle, and another grows, with points of its own.
 */
export interface SnowflakeModel {
    /**
     * Every triangle's corners, as x and y three times over, in units of the
     * first triangle's radius, with y up. The first triangle comes first, and
     * then each step's, from `findStepStart`. A triangle that hasn't grown
     * yet is flat.
     */
    readonly corners: Float32Array;
    /** Changes whenever `corners` does. */
    readonly version: number;
    /** How far the flake has turned, in radians. */
    readonly turn: number;
    /** How many steps have grown, with part of a step for the one growing now. */
    readonly stepsGrown: number;
    /** How sharp its points are, from `MIN_SHARPNESS` to `MAX_SHARPNESS`. */
    sharpness: number;
    /** Melts this flake, and grows another. */
    readonly growAnother: () => void;
    readonly update: (deltaMs: number) => void;
}

/** Returns where a step's triangles start in the list, where step 0 is the first triangle. */
export function findStepStart(step: number): number {
    return step === 0 ? 0 : 4 ** (step - 1);
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SnowflakeModelOptions {
    readonly random: Random;
    /** How many steps have grown already. Defaults to 0. */
    readonly stepsGrown?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSnowflakeModel({ random, stepsGrown: startSteps = 0 }: SnowflakeModelOptions): SnowflakeModel {
    const corners = new Float32Array(TRIANGLE_COUNT * 6);
    /** How many triangles of each step have been placed so far, as they're worked out. */
    const placed = new Uint32Array(MAX_STEPS + 1);
    let phase: 'growing' | 'resting' | 'melting' = 'growing';
    /** How far through the steps it is. `stepsGrown` smooths it, so that each step starts and ends gently. */
    let progress = startSteps;
    let restMs = 0;
    let turn = 0;
    let sharpness = chooseSharpness();
    let version = 0;
    placeTriangles();

    return {
        corners,
        get version() {
            return version;
        },
        get turn() {
            return turn;
        },
        get stepsGrown() {
            return findStepsGrown();
        },
        get sharpness() {
            return sharpness;
        },
        set sharpness(value) {
            sharpness = value;
            placeTriangles();
        },

        growAnother() {
            phase = 'melting';
        },

        update(deltaMs) {
            turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
            if (deltaMs === 0) return;
            switch (phase) {
                case 'growing':
                    progress = Math.min(MAX_STEPS, progress + deltaMs / GROW_MS);
                    if (progress === MAX_STEPS) {
                        phase = 'resting';
                        restMs = REST_MS;
                    }
                    break;
                case 'resting':
                    restMs -= deltaMs;
                    if (restMs <= 0) phase = 'melting';
                    return;
                case 'melting':
                    progress = Math.max(0, progress - deltaMs / MELT_MS);
                    if (progress === 0) {
                        phase = 'growing';
                        sharpness = chooseSharpness();
                    }
                    break;
            }
            placeTriangles();
        },
    };

    function chooseSharpness(): number {
        return random.between(0.75, 1.05);
    }

    function findStepsGrown(): number {
        const step = Math.floor(progress);
        const part = progress - step;
        return step + part * part * (3 - 2 * part);
    }

    function placeTriangles(): void {
        version++;
        placed.fill(0);
        const grown = findStepsGrown();
        // Round the triangle clockwise, so that out from a side is always on its left
        const [ax, ay, bx, by, cx, cy] = FIRST_TRIANGLE;
        placeTriangle(0, ax, ay, bx, by, cx, cy);
        placeSide(1, ax, ay, bx, by, grown);
        placeSide(1, bx, by, cx, cy, grown);
        placeSide(1, cx, cy, ax, ay, grown);
    }

    /** Places the triangle that a step adds to the side from (`ax`, `ay`) to (`bx`, `by`), and those that later steps add to the four sides it leaves. */
    function placeSide(step: number, ax: number, ay: number, bx: number, by: number, grown: number): void {
        const thirdX = (bx - ax) / 3;
        const thirdY = (by - ay) / 3;
        const height = Math.max(0, Math.min(1, grown - step + 1)) * sharpness * EQUAL_HEIGHT;
        const fromX = ax + thirdX;
        const fromY = ay + thirdY;
        const toX = bx - thirdX;
        const toY = by - thirdY;
        const tipX = (ax + bx) / 2 - thirdY * height;
        const tipY = (ay + by) / 2 + thirdX * height;
        placeTriangle(step, fromX, fromY, tipX, tipY, toX, toY);
        if (step === MAX_STEPS) return;
        placeSide(step + 1, ax, ay, fromX, fromY, grown);
        placeSide(step + 1, fromX, fromY, tipX, tipY, grown);
        placeSide(step + 1, tipX, tipY, toX, toY, grown);
        placeSide(step + 1, toX, toY, bx, by, grown);
    }

    function placeTriangle(step: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
        const at = (findStepStart(step) + placed[step]) * 6;
        placed[step]++;
        corners[at] = ax;
        corners[at + 1] = ay;
        corners[at + 2] = bx;
        corners[at + 3] = by;
        corners[at + 4] = cx;
        corners[at + 5] = cy;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long each step takes to grow and to melt, how long the finished flake rests, and how long it takes to turn once. */
const GROW_MS = 2800;
const MELT_MS = 380;
const REST_MS = 12_000;
const TURN_MS = 160_000;
/** The height of a triangle with three equal sides, as a share of a side. */
const EQUAL_HEIGHT = Math.sqrt(3) / 2;
const FIRST_TRIANGLE = [0, 1, EQUAL_HEIGHT, -0.5, -EQUAL_HEIGHT, -0.5] as const;
