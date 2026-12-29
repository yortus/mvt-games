import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type MandelbrotPalette = 'dusk' | 'copper' | 'reef';
export const MANDELBROT_PALETTES: readonly MandelbrotPalette[] = ['dusk', 'copper', 'reef'];

/**
 * The part of the Mandelbrot set in view, on the plane of complex numbers.
 * The view falls toward a place on the set's edge, climbs back out until it
 * shows the whole set, and then falls toward another.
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
    /** How far through the fall it is, which `depth` smooths, so that it slows down at each end. */
    let progress = startDepth;
    let isClimbing = false;
    let isHurrying = false;
    let colourShift = 0;

    const model: MandelbrotModel = {
        get centreX() {
            return findCentre(HOME.x, PLACES[placeIndex].x);
        },
        get centreY() {
            return findCentre(HOME.y, PLACES[placeIndex].y);
        },
        get spanY() {
            return WIDEST_SPAN * (DEEPEST_SPAN / WIDEST_SPAN) ** model.depth;
        },
        get depth() {
            return progress * progress * (3 - 2 * progress);
        },
        get colourShift() {
            return colourShift;
        },
        speed: 1,
        palette: 'dusk',

        fallElsewhere() {
            isClimbing = true;
            isHurrying = true;
        },

        update(deltaMs) {
            colourShift = (colourShift + deltaMs / COLOUR_MS) % 1;
            // A hurried climb goes on even while the view is held still
            const speed = isHurrying ? HURRY : model.speed;
            if (!isClimbing) {
                progress = Math.min(1, progress + (deltaMs * speed) / FALL_MS);
                isClimbing = progress === 1;
                return;
            }
            progress = Math.max(0, progress - (deltaMs * speed) / CLIMB_MS);
            if (progress > 0) return;
            isClimbing = false;
            isHurrying = false;
            // Any place but the last one
            placeIndex = (placeIndex + 1 + random.nextIndex(PLACES.length - 1)) % PLACES.length;
        },
    };
    return model;

    /** Returns the middle of the view along one axis. It moves so that everything seems to spread out from one still point. */
    function findCentre(home: number, place: number): number {
        return place + ((home - place) * (model.spanY - DEEPEST_SPAN)) / (WIDEST_SPAN - DEEPEST_SPAN);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FALL_MS = 75_000;
const CLIMB_MS = 30_000;
/** How many times faster it climbs when the visitor is waiting for another place. */
const HURRY = 6;
const COLOUR_MS = 50_000;

/** The middle of the whole set. */
const HOME = { x: -0.65, y: 0 };
/** Places on the set's edge with plenty to see all the way down. */
const PLACES: readonly { readonly x: number; readonly y: number }[] = [
    { x: -0.743643887, y: 0.131825904 },
    { x: 0.2929859, y: 0.6117848 },
    { x: -0.1011, y: 0.9563 },
    { x: 0.286931869, y: 0.014286694 },
    { x: -1.25066, y: 0.02012 },
    { x: -0.235125, y: 0.827215 },
];
