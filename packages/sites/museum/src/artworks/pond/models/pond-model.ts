import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most rings that cross the pond at once, and how many fish live in it. */
export const MAX_RINGS = 28;
export const FISH_COUNT = 3;

/**
 * A pond in the rain, 1 across and 1 down. Each drop starts a ring, which
 * spreads until it's too faint to see. The fish wander about under the
 * water. For a while after a visitor touches it, they swim to the place.
 */
export interface PondModel {
    /** Where each ring started, as x and y, and how long ago in seconds, one ring after another. A ring that hasn't started is far older than any that shows. */
    readonly rings: Float32Array;
    /** Each fish's place, as x and y, and its heading, one fish after another. */
    readonly fish: Float32Array;
    /** How far through a stroke of its tail each fish is, in radians. */
    readonly strokes: Float32Array;
    /** How hard it rains, from 0 to 1. */
    rain: number;
    /** How long the pond has been there, in seconds, for the ripples of the wind. */
    readonly seconds: number;
    readonly touch: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PondModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createPondModel({ random }: PondModelOptions): PondModel {
    const rings = new Float32Array(MAX_RINGS * 3).fill(GONE);
    const fish = new Float32Array(FISH_COUNT * 3);
    const strokes = new Float32Array(FISH_COUNT);
    const bends = new Float32Array(FISH_COUNT);
    let nextRing = 0;
    let msToDrop = 0;
    let seconds = 0;
    let callX = 0;
    let callY = 0;
    let callMs = 0;
    for (let i = 0; i < FISH_COUNT; i++) {
        fish[i * 3] = random.between(0.2, 0.8);
        fish[i * 3 + 1] = random.between(0.2, 0.8);
        fish[i * 3 + 2] = random.between(-Math.PI, Math.PI);
        strokes[i] = random.between(0, 2 * Math.PI);
        bends[i] = random.between(-1, 1);
    }
    // A few drops have fallen already
    for (let i = 0; i < 5; i++) startRing(random.next(), random.next(), random.between(0, 2.4));

    const model: PondModel = {
        rings,
        fish,
        strokes,
        rain: 0.35,
        get seconds() {
            return seconds;
        },

        touch(x, y) {
            startRing(x, y, 0);
            callX = x;
            callY = y;
            callMs = CALL_MS;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            const deltaSeconds = deltaMs / 1000;
            seconds += deltaSeconds;
            callMs = Math.max(0, callMs - deltaMs);
            for (let i = 0; i < MAX_RINGS; i++) rings[i * 3 + 2] += deltaSeconds;
            if (model.rain > 0) {
                // From a drop every few seconds to seven a second
                msToDrop -= deltaMs * (0.25 + 6.75 * model.rain ** 1.5);
                while (msToDrop <= 0) {
                    startRing(random.next(), random.next(), 0);
                    msToDrop += random.between(300, 1700);
                }
            }
            for (let i = 0; i < FISH_COUNT; i++) swim(i, deltaSeconds);
        },
    };
    return model;

    function startRing(x: number, y: number, age: number): void {
        rings[nextRing * 3] = x;
        rings[nextRing * 3 + 1] = y;
        rings[nextRing * 3 + 2] = age;
        nextRing = (nextRing + 1) % MAX_RINGS;
    }

    function swim(i: number, deltaSeconds: number): void {
        const x = fish[i * 3];
        const y = fish[i * 3 + 1];
        const heading = fish[i * 3 + 2];
        bends[i] = Math.max(-1, Math.min(1, bends[i] + random.between(-1, 1) * 2.4 * deltaSeconds));
        let speed = 0.045;
        let turn = bends[i] * 0.7;
        const isCalled = callMs > 0;
        // Each fish keeps to its own side of the place, so they don't all end up in one spot
        const side = (i / FISH_COUNT) * 2 * Math.PI;
        const targetX = isCalled ? callX + 0.07 * Math.cos(side) : 0.5;
        const targetY = isCalled ? callY + 0.07 * Math.sin(side) : 0.5;
        const away = Math.hypot(targetX - x, targetY - y);
        if (isCalled || away > 0.34) {
            const wanted = Math.atan2(targetY - y, targetX - x);
            const off = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
            turn = off * (isCalled ? 2.6 : 0.9);
            if (isCalled) speed = 0.03 + 0.4 * Math.min(0.4, away);
        }
        // Other fish turn it aside
        for (let j = 0; j < FISH_COUNT; j++) {
            if (j === i) continue;
            const dx = fish[j * 3] - x;
            const dy = fish[j * 3 + 1] - y;
            if (dx * dx + dy * dy > 0.024) continue;
            turn += Math.sin(heading - Math.atan2(dy, dx)) >= 0 ? 1.1 : -1.1;
        }
        const next = heading + Math.max(-2.2, Math.min(2.2, turn)) * deltaSeconds;
        fish[i * 3] = x + Math.cos(next) * speed * deltaSeconds;
        fish[i * 3 + 1] = y + Math.sin(next) * speed * deltaSeconds;
        fish[i * 3 + 2] = next;
        strokes[i] = (strokes[i] + (2.6 + 40 * speed) * deltaSeconds) % (2 * Math.PI);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** An age at which a ring has faded altogether, in seconds. */
const GONE = 1000;
/** How long the fish stay interested in a place. */
const CALL_MS = 9000;
