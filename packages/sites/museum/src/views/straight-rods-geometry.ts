import type { Geometry3D } from '@pixi/3d';
import { createMeshParts, type Point } from './mesh-parts';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates two rings, one above the other, joined by straight rods, standing
 * on the origin. Every rod leans the same way as its neighbours, and a second
 * set leans the other way. Together they make a waist with a smooth curve (a
 * hyperboloid), though no part of it bends.
 */
export function createStraightRodsGeometry(): Geometry3D {
    const { addTube, createGeometry } = createMeshParts();
    for (let i = 0; i < RODS_EACH_WAY; i++) {
        const angle = (i / RODS_EACH_WAY) * 2 * Math.PI;
        addTube(placeOnRing(angle, RING_RADIUS), placeOnRing(angle + LEAN, HEIGHT - RING_RADIUS), ROD_RADIUS, BRASS);
        addTube(placeOnRing(angle, RING_RADIUS), placeOnRing(angle - LEAN, HEIGHT - RING_RADIUS), ROD_RADIUS, STEEL);
    }
    for (const y of [RING_RADIUS, HEIGHT - RING_RADIUS]) {
        for (let i = 0; i < RING_SIDES; i++) {
            addTube(placeOnRing((i / RING_SIDES) * 2 * Math.PI, y), placeOnRing(((i + 1) / RING_SIDES) * 2 * Math.PI, y), RING_RADIUS, BRASS);
        }
    }
    return createGeometry();
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const RODS_EACH_WAY = 20;
/** How far round the top ring is from the bottom one, for each rod, in radians. */
const LEAN = 2.1;
const HEIGHT = 1.2;
const RADIUS = 0.4;
const ROD_RADIUS = 0.0065;
const RING_RADIUS = 0.013;
const RING_SIDES = 64;
const BRASS = [0.72, 0.42, 0.13] as const;
const STEEL = [0.18, 0.24, 0.33] as const;

function placeOnRing(angle: number, y: number): Point {
    return [Math.cos(angle) * RADIUS, y, Math.sin(angle) * RADIUS];
}
