import type { Geometry3D } from '@pixi/3d';
import { createMeshParts, type MeshColour } from './mesh-parts';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a pyramid that grew from its tip, standing on the origin. The top
 * layer is one cube. A cube goes into the next layer down wherever an odd
 * number of the four places round the one above it hold a cube.
 */
export function createGrownPyramidGeometry(): Geometry3D {
    const { addBox, createGeometry } = createMeshParts();
    let layer = new Set([0]);
    for (let depth = 0; depth < LAYERS; depth++) {
        const colour = findColour(depth / (LAYERS - 1));
        const counts = new Map<number, number>();
        for (const place of layer) {
            const x = Math.round(place / ROW);
            const z = place - x * ROW;
            addBox([x * CELL, (LAYERS - depth - 0.5) * CELL_HEIGHT, z * CELL], [CELL, CELL_HEIGHT, CELL], colour);
            for (const beside of [place - 1, place + 1, place - ROW, place + ROW]) counts.set(beside, (counts.get(beside) ?? 0) + 1);
        }
        layer = new Set([...counts].filter(([, count]) => count % 2 === 1).map(([place]) => place));
    }
    return createGeometry();
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LAYERS = 16;
/** The pyramid is `2 * LAYERS - 1` cells wide at its foot. */
const CELL = 0.88 / (2 * LAYERS - 1);
const CELL_HEIGHT = 0.054;
/** A place in a layer is one number: `x * ROW + z`, both from the middle. */
const ROW = 1000;

/** From a warm yellow at the tip to a deep violet at the foot. */
function findColour(share: number): MeshColour {
    const [from, to, part] = share < 0.5 ? [TIP, MIDDLE, share * 2] : [MIDDLE, FOOT, share * 2 - 1];
    return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part, from[2] + (to[2] - from[2]) * part];
}

const TIP: MeshColour = [0.95, 0.55, 0.10];
const MIDDLE: MeshColour = [0.72, 0.13, 0.12];
const FOOT: MeshColour = [0.12, 0.06, 0.26];
