import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type MandelbrotPalette = 'dusk' | 'copper' | 'reef';
export const MANDELBROT_PALETTES: readonly MandelbrotPalette[] = ['dusk', 'copper', 'reef'];

/**
 * The part of the Mandelbrot set in view, on the plane of complex numbers.
 * The view falls toward a place on the set's edge, climbs back out until it
 * shows the whole set, and then falls toward another. The visitor can choose
 * a place, from wherever the view is. That place glides to the middle, and
 * the view falls straight toward it.
 */
export interface MandelbrotModel {
    /** The middle of the view. */
    readonly centreX: number;
    readonly centreY: number;
    /** How much of the plane the view is tall. */
    readonly spanY: number;
    /** How far in the view is, from 0 for the whole set to 1 for the deepest it goes. */
    readonly depth: number;
    /** How far the colours have moved along, where 1 is once through them all. */
    readonly colourShift: number;
    /** How fast the view moves, where 1 is its usual speed and 0 is not at all. */
    speed: number;
    palette: MandelbrotPalette;
    /** How many places the visitor has chosen, and where the last one is. */
    readonly choiceCount: number;
    readonly chosenX: number;
    readonly chosenY: number;
    /** Brings a place to the middle and falls toward it, for as long as there's something to see there. */
    readonly fallToward: (x: number, y: number) => void;
    /** Climbs out quickly from here, to fall toward another place. */
    readonly fallElsewhere: () => void;
    readonly update: (deltaMs: number) => void;
}

/** How much of the plane the view is tall, showing the whole set, and at its deepest. A shader's numbers run out of digits much beyond that. */
export const WIDEST_SPAN = 2.6;
export const DEEPEST_SPAN = 0.0003;

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MandelbrotModelOptions {
    /** Chooses each place to fall toward. */
    readonly random: Random;
    /** How far in it starts. Defaults to 0.25, so there's something to see at once. */
    readonly depth?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMandelbrotModel({ random, depth: startDepth = 0.25 }: MandelbrotModelOptions): MandelbrotModel {
    let placeIndex = random.nextIndex(PLACES.length);
    let leg: Leg = { from: HOME, to: { ...PLACES[placeIndex], depth: 1 }, ms: FALL_MS, pace: 'usual' };
    /** How far through the leg it is. */
    let progress = startDepth;
    let restMs = 0;
    let colourShift = 0;
    let choiceCount = 0;
    let chosenX = 0;
    let chosenY = 0;

    const model: MandelbrotModel = {
        get centreX() {
            return findCentre(leg.from.x, leg.to.x);
        },
        get centreY() {
            return findCentre(leg.from.y, leg.to.y);
        },
        get spanY() {
            return findSpan(model.depth);
        },
        get depth() {
            const { from, to, pace } = leg;
            return from.depth + (to.depth - from.depth) * (pace === 'chosen' ? easeQuickly(progress) : easeGently(progress));
        },
        get colourShift() {
            return colourShift;
        },
        speed: 1,
        palette: 'dusk',

        get choiceCount() {
            return choiceCount;
        },
        get chosenX() {
            return chosenX;
        },
        get chosenY() {
            return chosenY;
        },

        fallToward(x, y) {
            // A hand can miss the edge by a hair, which would leave nothing to see further in
            const place = findEdgeWithin(model.spanY * AIM, x, y);
            chosenX = place.x;
            chosenY = place.y;
            choiceCount++;
            const { depth } = model;
            const bottom = findDepthToSee(place.x, place.y, depth);
            setOff({ ...place, depth: bottom }, Math.max(GLIDE_MS, CHOSEN_FALL_MS * (bottom - depth)), 'chosen');
        },

        fallElsewhere() {
            setOff(HOME, Math.max(LEAST_CLIMB_MS, (model.depth * CLIMB_MS) / HURRY), 'hurried');
        },

        update(deltaMs) {
            colourShift = (colourShift + deltaMs / COLOUR_MS) % 1;
            if (restMs > 0) {
                restMs = Math.max(0, restMs - deltaMs);
                if (restMs === 0) setOff(HOME, CLIMB_MS, 'usual');
                return;
            }
            // The visitor has asked for the other legs, so they go on even while the view is held still
            const speed = leg.pace === 'usual' ? model.speed : 1;
            progress = Math.min(1, progress + (deltaMs * speed) / leg.ms);
            if (progress < 1) return;
            if (leg.to !== HOME) {
                if (leg.pace === 'chosen') restMs = REST_MS;
                else setOff(HOME, CLIMB_MS, 'usual');
                return;
            }
            // Any place but the last one
            placeIndex = (placeIndex + 1 + random.nextIndex(PLACES.length - 1)) % PLACES.length;
            setOff({ ...PLACES[placeIndex], depth: 1 }, FALL_MS, 'usual');
        },
    };
    return model;

    /** Starts a new leg from the view as it is now. */
    function setOff(to: View, ms: number, pace: Leg['pace']): void {
        const from = { x: model.centreX, y: model.centreY, depth: model.depth };
        leg = { from, to, ms, pace };
        progress = 0;
        restMs = 0;
    }

    /** Returns the middle of the view along one axis. It moves so that everything seems to spread out from one still point, or from the place that the visitor chose, once that has glided to the middle. */
    function findCentre(from: number, to: number): number {
        const fromSpan = findSpan(leg.from.depth);
        if (leg.pace === 'chosen') {
            const left = 1 - easeGently(Math.min(1, (progress * leg.ms) / GLIDE_MS));
            return to + ((from - to) / fromSpan) * left * model.spanY;
        }
        const toSpan = findSpan(leg.to.depth);
        // A leg that goes no deeper only has to move across
        if (Math.abs(fromSpan - toSpan) < 1e-9) return from + (to - from) * easeGently(progress);
        return to + ((from - to) * (model.spanY - toSpan)) / (fromSpan - toSpan);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface View {
    readonly x: number;
    readonly y: number;
    readonly depth: number;
}

/** One way from a view to another: at its usual speed, hurrying out for another place, or toward the one that the visitor chose. */
interface Leg {
    readonly from: View;
    readonly to: View;
    readonly ms: number;
    readonly pace: 'usual' | 'hurried' | 'chosen';
}

const FALL_MS = 75_000;
const CLIMB_MS = 30_000;
/** How many times faster it climbs when the visitor is waiting for another place. */
const HURRY = 6;
const LEAST_CLIMB_MS = 800;
/** How long a fall toward the visitor's choice takes from the whole set, and how long it rests there. */
const CHOSEN_FALL_MS = 30_000;
const REST_MS = 8000;
/** How long the visitor's choice takes to glide to the middle. */
const GLIDE_MS = 1800;
/** How far from the visitor's choice it may fall, in heights of the view. That's too little to notice. */
const AIM = 0.006;
/** How much deeper the visitor's choice always takes it, if there's any way left. This is a little over twice as close. */
const LEAST_FALL = 0.09;
const COLOUR_MS = 50_000;

/** The middle of the whole set. */
const HOME: View = { x: -0.65, y: 0, depth: 0 };
/** Places on the set's edge with plenty to see all the way down. */
const PLACES: readonly { readonly x: number; readonly y: number }[] = [
    { x: -0.743643887, y: 0.131825904 },
    { x: 0.2929859, y: 0.6117848 },
    { x: -0.1011, y: 0.9563 },
    { x: 0.286931869, y: 0.014286694 },
    { x: -1.25066, y: 0.02012 },
    { x: -0.235125, y: 0.827215 },
];

/** How many steps a point near the edge is followed for, as a place to fall toward is looked for. The picture follows some for longer, so it has colour there. */
const MOST_STEPS = 500;
/** How many places are tried each way from the middle, at each size. */
const REACH = 8;

function findSpan(depth: number): number {
    return WIDEST_SPAN * (DEEPEST_SPAN / WIDEST_SPAN) ** depth;
}

/** Speeds up and slows down over the whole way. */
function easeGently(t: number): number {
    return t * t * (3 - 2 * t);
}

/** Gets up to speed almost at once, and slows down over the last part. */
function easeQuickly(t: number): number {
    const top = 1 / (1 - (QUICK_START + SLOW_END) / 2);
    if (t < QUICK_START) return (top * t * t) / (2 * QUICK_START);
    if (t < 1 - SLOW_END) return top * (t - QUICK_START / 2);
    return 1 - (top * (1 - t) * (1 - t)) / (2 * SLOW_END);
}

const QUICK_START = 0.05;
const SLOW_END = 0.25;

/**
 * Returns the best place to fall toward within `reach` of another. The closer
 * a point is to the set's edge, the more steps it takes to leave. So this
 * looks at the places around, moves to the one that takes longest, and looks
 * around that more closely. Where they're all alike, it stays put.
 */
function findEdgeWithin(reach: number, x: number, y: number): { readonly x: number; readonly y: number } {
    let best = { x, y };
    let bestSteps = countSteps(x, y);
    for (let size = reach * 0.7; size > DEEPEST_SPAN * 0.02; size *= 0.3) {
        const { x: midX, y: midY } = best;
        for (let row = -REACH; row <= REACH; row++) {
            for (let col = -REACH; col <= REACH; col++) {
                const tryX = midX + (col / REACH) * size;
                const tryY = midY + (row / REACH) * size;
                const steps = countSteps(tryX, tryY);
                if (steps <= bestSteps) continue;
                bestSteps = steps;
                best = { x: tryX, y: tryY };
            }
        }
    }
    return best;
}

/** Returns how deep a fall toward a place can go before the view would be all one colour. It's always a little deeper than `depth`, if there's any way left. */
function findDepthToSee(x: number, y: number, depth: number): number {
    let deepest = Math.min(1, depth + LEAST_FALL);
    while (deepest < 1) {
        const next = Math.min(1, deepest + 0.04);
        if (!hasVariety(x, y, findSpan(next))) break;
        deepest = next;
    }
    return deepest;
}

/** Whether a view has more than one colour in it. */
function hasVariety(x: number, y: number, spanY: number): boolean {
    let least = MOST_STEPS;
    let most = 0;
    let isPartInside = false;
    for (let row = -REACH; row <= REACH; row++) {
        for (let col = -REACH; col <= REACH; col++) {
            const steps = countSteps(x + ((col / REACH) * spanY) / 2, y + ((row / REACH) * spanY) / 2);
            if (steps === 0) {
                isPartInside = true;
                continue;
            }
            least = Math.min(least, steps);
            most = Math.max(most, steps);
        }
    }
    // The colours follow the square root of the steps
    return most > 0 && (isPartInside || Math.sqrt(most) - Math.sqrt(least) > 1.2);
}

/** Returns how many steps a point takes to leave, or 0 if it's still here after the most. */
function countSteps(x: number, y: number): number {
    const fromCusp = (x - 0.25) * (x - 0.25) + y * y;
    if (fromCusp * (fromCusp + x - 0.25) < 0.25 * y * y || (x + 1) * (x + 1) + y * y < 0.0625) return 0;
    let zx = 0;
    let zy = 0;
    for (let i = 1; i <= MOST_STEPS; i++) {
        const nextX = zx * zx - zy * zy + x;
        zy = 2 * zx * zy + y;
        zx = nextX;
        if (zx * zx + zy * zy > 4) return i;
    }
    return 0;
}
