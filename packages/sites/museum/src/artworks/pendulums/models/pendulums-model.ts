import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const PENDULUM_COUNT = 100;
/** How many places each pendulum's trail remembers. */
export const TRAIL_LENGTH = 30;

/**
 * A hundred double pendulums, hung from one point and let go together at
 * rest, almost alike. Each is two arms of equal weight, the second hanging
 * from the end of the first. After a while they're let go again, from a new
 * pose. The visitor can lift them all by their tips, into a pose of their own.
 *
 * Every position is in metres from the point they hang from, with y down.
 */
export interface PendulumsModel {
    /** Where each pendulum's middle joint is, as x and y, one pendulum after another. */
    readonly joints: Float32Array;
    /** Where each pendulum's tip has been lately, as x and y. Each has `TRAIL_LENGTH` places, which wrap round. */
    readonly trails: Float32Array;
    /** Which place in every trail is the newest. */
    readonly newestInTrail: number;
    /** The angle between the first pendulum and the last as they're let go, in radians. Changing it lets them go again, from the same pose. */
    spread: number;
    /** Whether the visitor is holding them. */
    readonly isHeld: boolean;
    /** Lets them go again, from a new pose. */
    readonly letGoAgain: () => void;
    /** Gathers every pendulum, and holds its tip at a place, or as near to it as the arms reach. */
    readonly holdTipsAt: (x: number, y: number) => void;
    /** Lets them go from where they're held. */
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PendulumsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createPendulumsModel({ random }: PendulumsModelOptions): PendulumsModel {
    const angles1 = new Float64Array(PENDULUM_COUNT);
    const angles2 = new Float64Array(PENDULUM_COUNT);
    const speeds1 = new Float64Array(PENDULUM_COUNT);
    const speeds2 = new Float64Array(PENDULUM_COUNT);
    const joints = new Float32Array(PENDULUM_COUNT * 2);
    const trails = new Float32Array(PENDULUM_COUNT * TRAIL_LENGTH * 2);
    // Each arm's angular acceleration, as `accelerate` last worked it out
    const accelerations = new Float64Array(2);
    let startAngle1 = 0;
    let startAngle2 = 0;
    let spread = START_SPREAD;
    let newestInTrail = 0;
    let swingMs = 0;
    let isHeld = false;
    /** Which way the joint sticks out while they're held, 1 or -1. */
    let bendSide = 1;
    /** Time that has come in, and isn't swung through yet. */
    let waitingMs = 0;
    letGoAgain();

    return {
        joints,
        trails,
        get newestInTrail() {
            return newestInTrail;
        },
        get spread() {
            return spread;
        },
        set spread(value) {
            if (value === spread) return;
            spread = value;
            if (!isHeld) letGo();
        },
        get isHeld() {
            return isHeld;
        },
        letGoAgain,

        holdTipsAt(x, y) {
            if (!isHeld) {
                isHeld = true;
                // The joint stays on the side that it's on already, by the pendulum in the middle
                const middle = PENDULUM_COUNT >> 1;
                bendSide = Math.sin(angles1[middle] - angles2[middle]) < 0 ? -1 : 1;
            }
            const far = Math.max(LENGTH_1 - LENGTH_2, Math.min(LENGTH_1 + LENGTH_2, Math.hypot(x, y)));
            const toward = Math.atan2(x, y);
            // The two arms and the line to the tip make a triangle, and the lengths of its sides give its angles
            const cos = (LENGTH_1 * LENGTH_1 + far * far - LENGTH_2 * LENGTH_2) / (2 * LENGTH_1 * far);
            startAngle1 = toward + bendSide * Math.acos(Math.max(-1, Math.min(1, cos)));
            startAngle2 = Math.atan2(far * Math.sin(toward) - LENGTH_1 * Math.sin(startAngle1), far * Math.cos(toward) - LENGTH_1 * Math.cos(startAngle1));
        },

        release() {
            if (!isHeld) return;
            isHeld = false;
            letGo();
        },

        update(deltaMs) {
            waitingMs += deltaMs;
            while (waitingMs >= TRAIL_STEP_MS) {
                waitingMs -= TRAIL_STEP_MS;
                if (isHeld) gather();
                else swingAll();
                newestInTrail = (newestInTrail + 1) % TRAIL_LENGTH;
                for (let i = 0; i < PENDULUM_COUNT; i++) place(i, newestInTrail);
            }
        },
    };

    /** Swings every pendulum through one step, or lets them go again if they've swung for long enough. */
    function swingAll(): void {
        swingMs += TRAIL_STEP_MS;
        if (swingMs > SWING_MS) letGoAgain();
        for (let i = 0; i < PENDULUM_COUNT; i++) {
            for (let tick = 0; tick < TICKS_PER_STEP; tick++) swing(i, TRAIL_STEP_MS / TICKS_PER_STEP / 1000);
        }
    }

    /** Moves every pendulum part of the way to the pose that it's held in, the short way round. */
    function gather(): void {
        const share = 1 - Math.exp(-TRAIL_STEP_MS / GATHER_MS);
        for (let i = 0; i < PENDULUM_COUNT; i++) {
            angles1[i] += findTurn(angles1[i], findStartAngle1(i)) * share;
            angles2[i] += findTurn(angles2[i], startAngle2) * share;
        }
    }

    /** Returns the angle that pendulum `i`'s first arm starts from, which is a little different for each. */
    function findStartAngle1(i: number): number {
        return startAngle1 + spread * (i / (PENDULUM_COUNT - 1) - 0.5);
    }

    function letGoAgain(): void {
        isHeld = false;
        startAngle1 = Math.PI * random.between(0.62, 0.95) * (random.next() < 0.5 ? -1 : 1);
        startAngle2 = startAngle1 + Math.PI * random.between(-0.35, 0.35);
        letGo();
    }

    /** Raises every pendulum to the starting pose, at rest, and clears the trails. */
    function letGo(): void {
        swingMs = 0;
        speeds1.fill(0);
        speeds2.fill(0);
        for (let i = 0; i < PENDULUM_COUNT; i++) {
            angles1[i] = findStartAngle1(i);
            angles2[i] = startAngle2;
            for (let at = 0; at < TRAIL_LENGTH; at++) place(i, at);
        }
    }

    /** Works out where pendulum `i` is, and writes its tip at `at` in its trail. */
    function place(i: number, at: number): void {
        const x = LENGTH_1 * Math.sin(angles1[i]);
        const y = LENGTH_1 * Math.cos(angles1[i]);
        joints[i * 2] = x;
        joints[i * 2 + 1] = y;
        const index = (i * TRAIL_LENGTH + at) * 2;
        trails[index] = x + LENGTH_2 * Math.sin(angles2[i]);
        trails[index + 1] = y + LENGTH_2 * Math.cos(angles2[i]);
    }

    /** Advances pendulum `i` by `dt` seconds, by the midpoint method: each change is measured halfway through the step. */
    function swing(i: number, dt: number): void {
        accelerate(angles1[i], angles2[i], speeds1[i], speeds2[i]);
        const midSpeed1 = speeds1[i] + (accelerations[0] * dt) / 2;
        const midSpeed2 = speeds2[i] + (accelerations[1] * dt) / 2;
        accelerate(angles1[i] + (speeds1[i] * dt) / 2, angles2[i] + (speeds2[i] * dt) / 2, midSpeed1, midSpeed2);
        angles1[i] += midSpeed1 * dt;
        angles2[i] += midSpeed2 * dt;
        speeds1[i] += accelerations[0] * dt;
        speeds2[i] += accelerations[1] * dt;
    }

    /** Sets `accelerations`, by the equations of motion for two arms of equal weight. */
    function accelerate(a1: number, a2: number, s1: number, s2: number): void {
        const sin = Math.sin(a1 - a2);
        const cos = Math.cos(a1 - a2);
        // 3 - cos(2(a1 - a2))
        const below = 4 - 2 * cos * cos;
        accelerations[0] = (-3 * GRAVITY * Math.sin(a1) - GRAVITY * Math.sin(a1 - 2 * a2)
            - 2 * sin * (s2 * s2 * LENGTH_2 + s1 * s1 * LENGTH_1 * cos)) / (LENGTH_1 * below);
        accelerations[1] = (2 * sin * (2 * s1 * s1 * LENGTH_1 + 2 * GRAVITY * Math.cos(a1) + s2 * s2 * LENGTH_2 * cos)) / (LENGTH_2 * below);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const GRAVITY = 9.81;
/** Each arm's length, in metres. */
const LENGTH_1 = 1;
const LENGTH_2 = 0.75;
const START_SPREAD = 0.01;
/** How long they swing before they're let go again. */
const SWING_MS = 30_000;
/** A trail remembers a place this often. Each step between them is swung through in small, fixed ticks. */
const TRAIL_STEP_MS = 1000 / 60;
const TICKS_PER_STEP = 8;
/** How long they take to come most of the way to the visitor's hand. */
const GATHER_MS = 70;

/** Returns the shortest turn from one angle to another. */
function findTurn(from: number, to: number): number {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
