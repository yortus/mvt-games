import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const FIREFLY_COUNT = 160;
/** The wood is 1 high, and this wide. */
export const WOOD_WIDTH = 1.5;

/**
 * Fireflies in a wood, that nobody leads. Each has a clock of its own, and
 * flashes when it comes round. One that sees a neighbour flash moves its
 * clock on a little, so that before long they flash together. A while after
 * they do, a breeze scatters them, and they start again.
 */
export interface FirefliesModel {
    /** Where each one is, as x and y, one after another. The ones further down are nearer to the viewer. */
    readonly places: Float32Array;
    /** How brightly each one shines, from 0 to 1. */
    readonly lights: Float32Array;
    /** Changes whenever they do. */
    readonly version: number;
    /** How brightly they shine between them, where 1 is all of them at once. */
    readonly brightness: number;
    /** How well they keep time together, from 0 to 1. */
    readonly togetherness: number;
    /** How closely each one watches its neighbours, from 0 for not at all to 1. */
    attention: number;
    /** Sets every clock to a time of its own. */
    readonly scatter: () => void;
    /** Makes the ones close to a place flash now. */
    readonly startle: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FirefliesModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFirefliesModel({ random }: FirefliesModelOptions): FirefliesModel {
    const homes = new Float32Array(FIREFLY_COUNT * 2);
    const places = new Float32Array(FIREFLY_COUNT * 2);
    const lights = new Float32Array(FIREFLY_COUNT);
    /** Each one's clock, from 0 just after a flash to 1 at the next. */
    const clocks = new Float32Array(FIREFLY_COUNT);
    const paces = new Float32Array(FIREFLY_COUNT);
    /** How long ago each one flashed. */
    const ages = new Float32Array(FIREFLY_COUNT).fill(Infinity);
    const sways = new Float32Array(FIREFLY_COUNT);
    let attention = 0.5;
    let version = 0;
    let seconds = 0;
    let togetherSeconds = 0;
    let brightness = 0;
    let togetherness = 0;
    for (let i = 0; i < FIREFLY_COUNT; i++) {
        // Spread out evenly, on a spiral of steps that never line up
        homes[i * 2] = 0.04 + (WOOD_WIDTH - 0.08) * ((i * 0.6180340 + random.between(0, 0.03)) % 1);
        homes[i * 2 + 1] = 0.30 + 0.62 * ((i + random.next()) / FIREFLY_COUNT);
        paces[i] = 1 + random.between(-PACE_SPREAD, PACE_SPREAD);
        sways[i] = random.between(0, 100);
    }
    scatter();
    drift();

    return {
        places,
        lights,
        get version() {
            return version;
        },
        get brightness() {
            return brightness;
        },
        get togetherness() {
            return togetherness;
        },
        get attention() {
            return attention;
        },
        set attention(value) {
            attention = value;
        },
        scatter,

        startle(x, y) {
            for (let i = 0; i < FIREFLY_COUNT; i++) {
                if (ages[i] > 0.4 && Math.hypot(places[i * 2] - x, places[i * 2 + 1] - y) < STARTLE_REACH) flash(i);
            }
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            const deltaSeconds = deltaMs / 1000;
            seconds += deltaSeconds;
            for (let i = 0; i < FIREFLY_COUNT; i++) {
                ages[i] += deltaSeconds;
                clocks[i] += (deltaSeconds / PERIOD_SECONDS) * paces[i];
            }
            for (let i = 0; i < FIREFLY_COUNT; i++) if (clocks[i] >= 1) flash(i);
            drift();
            shine();
            togetherSeconds = togetherness > TOGETHER ? togetherSeconds + deltaSeconds : 0;
            if (togetherSeconds > BREEZE_SECONDS) scatter();
        },
    };

    function scatter(): void {
        for (let i = 0; i < FIREFLY_COUNT; i++) clocks[i] = random.next();
        togetherSeconds = 0;
    }

    /** Flashes one, and moves on the clock of every neighbour that sees it, more for one that's nearly due. One that comes due flashes too. */
    function flash(i: number): void {
        clocks[i] = 0;
        ages[i] = 0;
        for (let j = 0; j < FIREFLY_COUNT; j++) {
            // One that has only just flashed is dazzled by its own light
            if (ages[j] < DAZZLED_SECONDS) continue;
            const dx = homes[j * 2] - homes[i * 2];
            const dy = homes[j * 2 + 1] - homes[i * 2 + 1];
            if (dx * dx + dy * dy > SIGHT * SIGHT) continue;
            clocks[j] += MOST_NUDGE * attention * attention * clocks[j];
            if (clocks[j] >= 1) flash(j);
        }
    }

    function drift(): void {
        version++;
        for (let i = 0; i < FIREFLY_COUNT; i++) {
            const sway = sways[i] + seconds;
            places[i * 2] = homes[i * 2] + 0.022 * Math.sin(sway * 0.41) + 0.010 * Math.sin(sway * 1.07);
            places[i * 2 + 1] = homes[i * 2 + 1] + 0.016 * Math.sin(sway * 0.53 + 2) + 0.007 * Math.sin(sway * 1.31);
        }
    }

    function shine(): void {
        let sum = 0;
        let sumX = 0;
        let sumY = 0;
        for (let i = 0; i < FIREFLY_COUNT; i++) {
            const age = ages[i];
            // It lights up quickly, and fades slowly
            lights[i] = age < RISE_SECONDS ? age / RISE_SECONDS : Math.exp((RISE_SECONDS - age) / FADE_SECONDS);
            sum += lights[i];
            sumX += Math.cos(clocks[i] * 2 * Math.PI);
            sumY += Math.sin(clocks[i] * 2 * Math.PI);
        }
        brightness = sum / FIREFLY_COUNT;
        togetherness = Math.hypot(sumX, sumY) / FIREFLY_COUNT;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long a clock takes to come round, and how much one's pace can differ from the usual. */
const PERIOD_SECONDS = 1.7;
const PACE_SPREAD = 0.03;
/** How far a firefly sees, and how much a neighbour's flash can move its clock on, as a share of the time on it. */
const SIGHT = 0.24;
const MOST_NUDGE = 0.06;
const DAZZLED_SECONDS = 0.3;
const STARTLE_REACH = 0.22;
const RISE_SECONDS = 0.07;
const FADE_SECONDS = 0.22;
/** How well they must keep time, and for how long, before the breeze comes. */
const TOGETHER = 0.93;
const BREEZE_SECONDS = 40;
