import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type JuliaPalette = 'ember' | 'ice' | 'moss';
export const JULIA_PALETTES: readonly JuliaPalette[] = ['ember', 'ice', 'moss'];

/**
 * A Julia set, on the plane of complex numbers. One number, its shape number,
 * decides the whole picture. It drifts round a heart-shaped path, just
 * outside the largest part of the Mandelbrot set, where every picture is
 * intricate. The visitor can hold it somewhere else, and once it's released
 * it drifts on from there, and slowly returns to the path.
 */
export interface JuliaModel {
    readonly shapeX: number;
    readonly shapeY: number;
    /** Whether the visitor is holding the shape number still. */
    readonly isShapeHeld: boolean;
    /** How far the colours have moved along, where 1 is once through them all. */
    readonly colourShift: number;
    /** How fast the shape number drifts, where 1 is its usual speed and 0 is not at all. */
    driftSpeed: number;
    palette: JuliaPalette;
    /** Holds the shape number at a point on the plane. */
    readonly holdShapeAt: (x: number, y: number) => void;
    readonly releaseShape: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface JuliaModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createJuliaModel({ random }: JuliaModelOptions): JuliaModel {
    /** How far round the path it is. */
    let angle = random.between(0, 2 * Math.PI);
    // How far it is from the path, after the visitor has moved it
    let offX = 0;
    let offY = 0;
    let isShapeHeld = false;
    let colourShift = 0;

    const model: JuliaModel = {
        get shapeX() {
            return findPathX(angle) + offX;
        },
        get shapeY() {
            return findPathY(angle) + offY;
        },
        get isShapeHeld() {
            return isShapeHeld;
        },
        get colourShift() {
            return colourShift;
        },
        driftSpeed: 1,
        palette: 'ember',

        holdShapeAt(x, y) {
            isShapeHeld = true;
            offX = x - findPathX(angle);
            offY = y - findPathY(angle);
        },

        releaseShape() {
            isShapeHeld = false;
        },

        update(deltaMs) {
            colourShift = (colourShift + deltaMs / COLOUR_MS) % 1;
            if (isShapeHeld) return;
            const driftMs = deltaMs * model.driftSpeed;
            angle = (angle + (driftMs / PATH_MS) * 2 * Math.PI) % (2 * Math.PI);
            const left = Math.exp(-driftMs / RETURN_MS);
            offX *= left;
            offY *= left;
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much bigger the path is than the edge of the Mandelbrot set's largest part. */
const PATH_SCALE = 1.045;
/** How long the shape number takes to go once round its path, and most of the way back to it. */
const PATH_MS = 150_000;
const RETURN_MS = 12_000;
const COLOUR_MS = 60_000;

/** Returns the path's point at `angle`, by the formula for the edge of the Mandelbrot set's largest part, a cardioid. */
function findPathX(angle: number): number {
    return PATH_SCALE * (Math.cos(angle) / 2 - Math.cos(2 * angle) / 4);
}

function findPathY(angle: number): number {
    return PATH_SCALE * (Math.sin(angle) / 2 - Math.sin(2 * angle) / 4);
}
