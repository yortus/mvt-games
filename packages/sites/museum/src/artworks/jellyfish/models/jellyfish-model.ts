import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const JELLYFISH_COUNT = 7;
const ARMS_EACH = 9;
export const TOTAL_ARMS = JELLYFISH_COUNT * ARMS_EACH;
/** How many points each trailing arm has, from the bell to its tip. */
export const POINTS_PER_ARM = 18;

/**
 * Jellyfish in water that's 1 deep. Each one squeezes its bell, shoots
 * forward, and drifts until the next squeeze. Its arms trail behind. The
 * nearest of them are larger, and come last in every list.
 */
export interface JellyfishModel {
    /** Each one's middle, as x and y, and its size, one after another. The middle is where the bell opens. */
    readonly bells: Float32Array;
    /** Each one's heading, how far its bell is squeezed from 0 to 1, and a number from 0 to 1 for its colour. */
    readonly poses: Float32Array;
    /** The points of every arm, as x and y, one arm after another. */
    readonly arms: Float32Array;
    /** Changes whenever the arms do. */
    readonly version: number;
    /** How fast they squeeze, where 1 is as usual. */
    pulse: number;
    /** How much daylight reaches them, from 0 to 1. In the dark they glow. */
    daylight: number;
    readonly seconds: number;
    /** Calls them to a place for a while. */
    readonly callTo: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface JellyfishModelOptions {
    readonly random: Random;
    /** How wide the water is, where 1 is as wide as it's deep. */
    readonly waterWidth: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createJellyfishModel({ random, waterWidth }: JellyfishModelOptions): JellyfishModel {
    const bells = new Float32Array(JELLYFISH_COUNT * 3);
    const poses = new Float32Array(JELLYFISH_COUNT * 3);
    const speeds = new Float32Array(JELLYFISH_COUNT);
    const beats = new Float32Array(JELLYFISH_COUNT);
    const homes = new Float32Array(JELLYFISH_COUNT);
    const paces = new Float32Array(JELLYFISH_COUNT);
    const arms = new Float32Array(TOTAL_ARMS * POINTS_PER_ARM * 2);
    let pulse = 1;
    let version = 0;
    let seconds = 0;
    let callX = 0;
    let callY = 0;
    let callMs = 0;
    const sizes = Array.from({ length: JELLYFISH_COUNT }, (_, i) => 0.055 + 0.085 * (i / (JELLYFISH_COUNT - 1)) ** 1.4 + random.between(0, 0.012));
    for (let i = 0; i < JELLYFISH_COUNT; i++) {
        // Spread out from side to side, in no order of size
        const column = (i * 3) % JELLYFISH_COUNT;
        bells[i * 3] = ((column + random.between(0.25, 0.75)) / JELLYFISH_COUNT) * waterWidth;
        homes[i] = 0.27 + 0.5 * ((((i * 5) % JELLYFISH_COUNT) + random.next()) / JELLYFISH_COUNT);
        bells[i * 3 + 1] = homes[i];
        bells[i * 3 + 2] = sizes[i];
        poses[i * 3] = UP + random.between(-0.6, 0.6);
        poses[i * 3 + 2] = random.next();
        beats[i] = random.next();
        paces[i] = random.between(0.85, 1.15) * (0.075 / sizes[i]) ** 0.35;
        for (let arm = 0; arm < ARMS_EACH; arm++) {
            for (let point = 0; point < POINTS_PER_ARM; point++) {
                const at = findPoint(i, arm, point);
                arms[at] = bells[i * 3] - Math.cos(poses[i * 3]) * point * sizes[i] * ARM_STEP;
                arms[at + 1] = bells[i * 3 + 1] - Math.sin(poses[i * 3]) * point * sizes[i] * ARM_STEP;
            }
        }
    }
    // Long enough for the arms to hang as they would
    for (let i = 0; i < 50; i++) move(0.033);

    return {
        bells,
        poses,
        arms,
        daylight: 0.35,
        get pulse() {
            return pulse;
        },
        set pulse(value) {
            pulse = value;
        },
        get version() {
            return version;
        },
        get seconds() {
            return seconds;
        },

        callTo(x, y) {
            callX = x;
            callY = y;
            callMs = CALL_MS;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            callMs = Math.max(0, callMs - deltaMs);
            move(Math.min(deltaMs, 50) / 1000);
        },
    };

    function move(deltaSeconds: number): void {
        seconds += deltaSeconds;
        version++;
        for (let i = 0; i < JELLYFISH_COUNT; i++) {
            swim(i, deltaSeconds);
            for (let arm = 0; arm < ARMS_EACH; arm++) trail(i, arm, deltaSeconds);
        }
    }

    function swim(i: number, deltaSeconds: number): void {
        const size = bells[i * 3 + 2];
        beats[i] = (beats[i] + deltaSeconds * 0.42 * paces[i] * pulse) % 1;
        // A quick squeeze, and then a slow opening
        const beat = beats[i];
        const squeeze = beat < SQUEEZE_PART ? Math.sin((beat / SQUEEZE_PART) * (Math.PI / 2)) : Math.cos(((beat - SQUEEZE_PART) / (1 - SQUEEZE_PART)) * (Math.PI / 2)) ** 2;
        poses[i * 3 + 1] = squeeze;
        speeds[i] *= Math.exp(-0.75 * deltaSeconds);

        const x = bells[i * 3];
        const y = bells[i * 3 + 1];
        // It keeps to a depth of its own, which drifts. Above that, it barely tries, and sinks
        const home = homes[i] + 0.07 * Math.sin(seconds * 0.07 + i * 1.7);
        const effort = callMs > 0 ? 1.5 : 0.3 + 1.1 * smoothStep(home - 0.1, home + 0.1, y);
        if (beat < SQUEEZE_PART) speeds[i] += 0.8 * pulse * effort * size * deltaSeconds / SQUEEZE_PART;
        // Upward, swaying, unless it's near an edge, or has been called
        let wantedX = 0.8 * Math.sin(seconds * 0.11 + i * 2.1);
        let wantedY = -1;
        wantedX += 2.4 * smoothStep(0.2, 0, x) - 2.4 * smoothStep(waterWidth - 0.2, waterWidth, x);
        if (callMs > 0) {
            const away = Math.max(0.05, Math.hypot(callX - x, callY - y));
            wantedX += (2.6 * (callX - x)) / away;
            wantedY = (2.6 * (callY - y)) / away;
        }
        const heading = poses[i * 3];
        const off = Math.atan2(Math.sin(Math.atan2(wantedY, wantedX) - heading), Math.cos(Math.atan2(wantedY, wantedX) - heading));
        poses[i * 3] = heading + off * Math.min(1, (0.10 + 2.2 * speeds[i]) * deltaSeconds * (callMs > 0 ? 3 : 1.6));
        const margin = 0.8 * size;
        bells[i * 3] += (Math.cos(poses[i * 3]) * speeds[i] + 0.12 * (smoothStep(margin + 0.1, margin, x) - smoothStep(waterWidth - margin - 0.1, waterWidth - margin, x))) * deltaSeconds;
        // It sinks all the time, and the water carries it back from the edges
        bells[i * 3 + 1] += (Math.sin(poses[i * 3]) * speeds[i] + 0.85 * size * pulse + 0.12 * (smoothStep(margin + 0.1, margin, y) - smoothStep(0.9 - margin, 1 - margin, y))) * deltaSeconds;
        for (let j = 0; j < JELLYFISH_COUNT; j++) {
            if (j === i) continue;
            const dx = bells[i * 3] - bells[j * 3];
            const dy = bells[i * 3 + 1] - bells[j * 3 + 1];
            const room = 1.3 * (size + bells[j * 3 + 2]);
            const away = Math.hypot(dx, dy);
            if (away >= room || away === 0) continue;
            bells[i * 3] += (dx / away) * (room - away) * 0.6 * deltaSeconds;
            bells[i * 3 + 1] += (dy / away) * (room - away) * 0.6 * deltaSeconds;
        }
    }

    /** Pulls an arm along behind its bell. Each point follows the one before it, and drifts with the water. */
    function trail(i: number, arm: number, deltaSeconds: number): void {
        const size = bells[i * 3 + 2];
        const heading = poses[i * 3];
        const squeeze = poses[i * 3 + 1];
        const isFrilly = arm >= ARMS_EACH - FRILLS_EACH;
        const across = isFrilly ? ((arm - ARMS_EACH + FRILLS_EACH) - (FRILLS_EACH - 1) / 2) * 0.24 : (arm / (ARMS_EACH - FRILLS_EACH - 1)) * 2 - 1;
        const reach = across * size * (0.96 - 0.3 * squeeze);
        const step = size * ARM_STEP * (isFrilly ? 0.62 : 0.8 + 0.35 * Math.sin(arm * 2.7 + i));
        const inside = isFrilly ? 0.35 * size : 0;
        let from = findPoint(i, arm, 0);
        arms[from] = bells[i * 3] - Math.sin(heading) * reach + Math.cos(heading) * inside;
        arms[from + 1] = bells[i * 3 + 1] + Math.cos(heading) * reach + Math.sin(heading) * inside;
        for (let point = 1; point < POINTS_PER_ARM; point++) {
            const at = from + 2;
            const sway = Math.sin(seconds * 1.1 + point * 0.42 + arm * 1.3 + i * 2) * 0.05 * size;
            // Straight behind near the bell, and more as the water takes it further down
            const stiff = 0.55 / point;
            arms[at] += (-Math.cos(heading) * stiff * size + Math.cos(heading + Math.PI / 2) * sway) * deltaSeconds;
            arms[at + 1] += (-Math.sin(heading) * stiff * size + Math.sin(heading + Math.PI / 2) * sway + 0.6 * size) * deltaSeconds;
            const dx = arms[at] - arms[from];
            const dy = arms[at + 1] - arms[from + 1];
            const length = Math.hypot(dx, dy) || 1;
            if (length > step) {
                arms[at] = arms[from] + (dx / length) * step;
                arms[at + 1] = arms[from + 1] + (dy / length) * step;
            }
            from = at;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const UP = -Math.PI / 2;
/** How many of its arms are the thick, frilled ones in the middle. */
const FRILLS_EACH = 3;
/** The gap between two points of an arm, as a share of the bell's size. */
const ARM_STEP = 0.25;
/** How much of each beat is the squeeze. */
const SQUEEZE_PART = 0.24;
const CALL_MS = 8000;

function findPoint(i: number, arm: number, point: number): number {
    return ((i * ARMS_EACH + arm) * POINTS_PER_ARM + point) * 2;
}

function smoothStep(from: number, to: number, value: number): number {
    const part = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return part * part * (3 - 2 * part);
}
