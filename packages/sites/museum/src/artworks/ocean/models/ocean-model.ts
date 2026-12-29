import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many waves run across each other. */
export const WAVE_COUNT = 24;
/** The strongest wind, in metres a second. */
export const STRONGEST_WIND = 20;

/**
 * The open sea, as the sum of many plain waves. Lengths are in metres. Each
 * wave keeps its own direction and speed. Wind raises the short ones within a
 * moment. The long ones take much longer to build, and to die down.
 */
export interface OceanModel {
    /** The wind that raises the waves, from 0 to `STRONGEST_WIND`. */
    wind: number;
    /** For each wave, how fast its phase turns for each metre across and into the picture, and how far it has turned. One wave after another. */
    readonly waves: Float32Array;
    /** Each wave's height above the middle, and how steep it is at its steepest, and 0. One wave after another. */
    readonly sizes: Float32Array;
    /** Where the sun is, as a direction 1 long: right, up, and away from the viewer. */
    readonly sun: readonly [x: number, y: number, z: number];
    /** How high the eye is above the middle of the sea. It rides on the longest waves. */
    readonly eyeHeight: number;
    /** How long it has been watched for, in seconds, for the clouds. */
    readonly seconds: number;
    /** Puts the sun in a direction: how far to the right, and how high, as angles. */
    readonly placeSun: (right: number, up: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface OceanModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createOceanModel({ random }: OceanModelOptions): OceanModel {
    const waves = new Float32Array(WAVE_COUNT * 3);
    const sizes = new Float32Array(WAVE_COUNT * 3);
    const lengths = new Float32Array(WAVE_COUNT);
    const windWay = random.between(-2.3, -0.8);
    let wind = 9;
    let seconds = random.between(0, 200);
    let eyeHeight = 0;
    const sun: [number, number, number] = [0, 0, 1];
    for (let i = 0; i < WAVE_COUNT; i++) {
        const length = LONGEST * (SHORTEST / LONGEST) ** (i / (WAVE_COUNT - 1)) * random.between(0.92, 1.08);
        const turning = (2 * Math.PI) / length;
        // Mostly the way the wind blows. The short ones spread out more
        const way = windWay + random.between(-1, 1) * (0.35 + 0.9 * (i / WAVE_COUNT));
        lengths[i] = length;
        waves[i * 3] = Math.cos(way) * turning;
        waves[i * 3 + 1] = Math.sin(way) * turning;
        waves[i * 3 + 2] = random.between(0, 2 * Math.PI);
    }
    placeSun(random.between(-0.25, 0.25), 0.07);
    settleWaves(Infinity);
    findEyeHeight();

    return {
        waves,
        sizes,
        sun,
        get wind() {
            return wind;
        },
        set wind(value) {
            wind = value;
        },
        get eyeHeight() {
            return eyeHeight;
        },
        get seconds() {
            return seconds;
        },
        placeSun,

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            seconds += deltaSeconds;
            // In deep water, a wave four times as long goes twice as fast
            for (let i = 0; i < WAVE_COUNT; i++) {
                waves[i * 3 + 2] = (waves[i * 3 + 2] - deltaSeconds * Math.sqrt((GRAVITY * 2 * Math.PI) / lengths[i])) % (2 * Math.PI);
            }
            settleWaves(deltaSeconds);
            findEyeHeight();
        },
    };

    function placeSun(right: number, up: number): void {
        const height = Math.max(-0.12, Math.min(1.2, up));
        sun[0] = Math.sin(right) * Math.cos(height);
        sun[1] = Math.sin(height);
        sun[2] = Math.cos(right) * Math.cos(height);
    }

    /** Moves each wave toward the size that the wind would raise it to in the end. */
    function settleWaves(deltaSeconds: number): void {
        const longestRaised = Math.max(0.3, 0.42 * wind ** 1.6);
        for (let i = 0; i < WAVE_COUNT; i++) {
            // As steep as it can be, unless it's longer than any that this wind can raise
            const raised = Math.exp(-((Math.max(0, lengths[i] / longestRaised - 0.6)) ** 2) * 2.2);
            const steepness = MOST_STEEPNESS * raised * (0.45 + (0.55 * wind) / STRONGEST_WIND);
            const target = (steepness * lengths[i]) / (2 * Math.PI);
            const share = 1 - Math.exp(-deltaSeconds / (1.2 + 0.28 * lengths[i]));
            sizes[i * 3] += (target - sizes[i * 3]) * share;
            sizes[i * 3 + 1] = (sizes[i * 3] * 2 * Math.PI) / lengths[i];
        }
    }

    function findEyeHeight(): void {
        let lift = 0;
        for (let i = 0; i < WAVES_THAT_LIFT; i++) lift += sizes[i * 3] * Math.sin(waves[i * 3 + 2]);
        eyeHeight = EYE_ABOVE_SEA + 0.6 * lift;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LONGEST = 64;
const SHORTEST = 0.9;
const GRAVITY = 9.8;
/** The steepest that each wave gets, as a slope. A real one breaks at about 0.4, and here there are many, one on top of another. */
const MOST_STEEPNESS = 0.135;
const EYE_ABOVE_SEA = 5;
const WAVES_THAT_LIFT = 6;
