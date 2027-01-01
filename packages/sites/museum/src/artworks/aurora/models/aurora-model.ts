import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most ripples in the curtain at once. */
export const RIPPLE_COUNT = 4;

/** The northern lights. The picture is 1 wide. */
export interface AuroraModel {
    /** How hard the sun's wind blows, from 0 to 1. The lights follow it slowly. */
    wind: number;
    /** How strong the lights are, from 0 to about 1.5. */
    readonly strength: number;
    /** How far the curtains have drifted. They drift faster in a storm. */
    readonly drift: number;
    /** Each ripple's place across the picture, how long ago it started in seconds, and 0, one after another. */
    readonly ripples: Float32Array;
    /** Sends a ripple out along the curtain, from a place across the picture. */
    readonly ripple: (x: number) => void;
    /** Brings a storm that dies down again. */
    readonly startFlare: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface AuroraModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createAuroraModel({ random }: AuroraModelOptions): AuroraModel {
    const ripples = new Float32Array(RIPPLE_COUNT * 3);
    for (let i = 0; i < RIPPLE_COUNT; i++) ripples[i * 3 + 1] = GONE_SECONDS;
    let wind = 0.6;
    let strength = 0.75;
    // Each ticket has a stretch of sky of its own
    let drift = random.between(0, 400);
    let breath = random.between(0, 100);
    let flare = 0;
    let next = 0;
    let sinceRippleSeconds = Infinity;

    return {
        ripples,
        get wind() {
            return wind;
        },
        set wind(value) {
            wind = value;
        },
        get strength() {
            return strength;
        },
        get drift() {
            return drift;
        },

        ripple(x) {
            if (sinceRippleSeconds < LEAST_GAP_SECONDS) return;
            sinceRippleSeconds = 0;
            ripples[next * 3] = x;
            ripples[next * 3 + 1] = 0;
            next = (next + 1) % RIPPLE_COUNT;
        },

        startFlare() {
            flare = 1;
        },

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            sinceRippleSeconds += deltaSeconds;
            for (let i = 0; i < RIPPLE_COUNT; i++) ripples[i * 3 + 1] = Math.min(GONE_SECONDS, ripples[i * 3 + 1] + deltaSeconds);
            flare *= Math.exp(-deltaSeconds / FLARE_SECONDS);
            breath += deltaSeconds;
            const target = 0.25 + 0.75 * wind + 0.6 * flare + 0.16 * Math.sin(breath * 0.31) + 0.10 * Math.sin(breath * 0.83);
            strength += (target - strength) * (1 - Math.exp(-deltaSeconds / 1.2));
            drift += deltaSeconds * (0.35 + 1.1 * wind + 1.4 * flare);
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** By now, a ripple has left the picture. */
const GONE_SECONDS = 20;
const LEAST_GAP_SECONDS = 0.25;
/** How long a flare takes to die down to about a third. */
const FLARE_SECONDS = 7;
