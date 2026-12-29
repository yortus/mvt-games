import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type BurningShipSky = 'fire' | 'moon' | 'dawn';
export const BURNING_SHIP_SKIES: readonly BurningShipSky[] = ['fire', 'moon', 'dawn'];

/**
 * The part of the Burning Ship fractal in view, on the plane of complex
 * numbers, with its second axis pointing down. The view sails from one stop
 * to the next, pulling back on the way so that both can be seen, and waits a
 * while at each.
 */
export interface BurningShipModel {
    /** The middle of the view. */
    readonly centreX: number;
    readonly centreY: number;
    /** How much of the plane the view is tall. */
    readonly spanY: number;
    /** How far the flames have flickered along, where 1 is once through their colours. */
    readonly flicker: number;
    /** How brightly the flames burn, where 1 is usual. */
    glow: number;
    sky: BurningShipSky;
    /** Sets sail for the next stop now. It does nothing on the way to one. */
    readonly sailOn: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BurningShipModelOptions {
    /** Chooses the stop that the voyage starts from. */
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBurningShipModel({ random }: BurningShipModelOptions): BurningShipModel {
    let stopIndex = random.nextIndex(STOPS.length);
    let phase: 'waiting' | 'sailing' = 'waiting';
    let phaseMs = 0;
    let flicker = 0;

    const model: BurningShipModel = {
        get centreX() {
            return interpolate(STOPS[stopIndex].x, nextStop().x, findProgress());
        },
        get centreY() {
            return interpolate(STOPS[stopIndex].y, nextStop().y, findProgress());
        },
        get spanY() {
            const progress = findProgress();
            const from = STOPS[stopIndex];
            const to = nextStop();
            // It pulls back until the way between them would nearly fit, and then closes in
            const between = Math.max(from.spanY, to.spanY, 0.9 * Math.hypot(to.x - from.x, to.y - from.y));
            const straight = interpolate(Math.log(from.spanY), Math.log(to.spanY), progress);
            const pullBack = Math.log(between) - (Math.log(from.spanY) + Math.log(to.spanY)) / 2;
            return Math.exp(straight + pullBack * Math.sin(progress * Math.PI) ** 2);
        },
        get flicker() {
            return flicker;
        },
        glow: 1,
        sky: 'fire',

        sailOn() {
            if (phase === 'sailing') return;
            phase = 'sailing';
            phaseMs = 0;
        },

        update(deltaMs) {
            flicker = (flicker + deltaMs / FLICKER_MS) % 1;
            phaseMs += deltaMs;
            if (phase === 'waiting') {
                if (phaseMs >= WAIT_MS) model.sailOn();
            }
            else if (phaseMs >= SAIL_MS) {
                stopIndex = (stopIndex + 1) % STOPS.length;
                phase = 'waiting';
                phaseMs = 0;
            }
        },
    };
    return model;

    function nextStop(): Stop {
        return STOPS[(stopIndex + 1) % STOPS.length];
    }

    /** Returns how far it is from this stop to the next, from 0 to 1, starting and arriving gently. */
    function findProgress(): number {
        if (phase === 'waiting') return 0;
        const t = Math.min(1, phaseMs / SAIL_MS);
        return t * t * t * (t * (6 * t - 15) + 10);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const WAIT_MS = 14_000;
const SAIL_MS = 16_000;
const FLICKER_MS = 24_000;

interface Stop {
    readonly x: number;
    readonly y: number;
    readonly spanY: number;
}

/** The whole fractal, and ships of the fleet to its left, each with a smaller one near it. */
const STOPS: readonly Stop[] = [
    { x: -0.45, y: -0.5, spanY: 2.9 },
    { x: -1.755, y: -0.03, spanY: 0.105 },
    { x: -1.862, y: -0.0032, spanY: 0.016 },
    { x: -1.625, y: -0.002, spanY: 0.09 },
];

function interpolate(from: number, to: number, progress: number): number {
    return from + (to - from) * progress;
}
