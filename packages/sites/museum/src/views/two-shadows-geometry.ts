import type { Geometry3D } from '@pixi/3d';
import { BufferImageSource, Texture } from 'pixi.js';
import { createMeshParts, type MeshColour } from './mesh-parts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The two animals whose shadows the block casts. */
export type ShadowAnimal = 'rabbit' | 'duck';

/** How wide and how tall the block is, in metres. */
export const TWO_SHADOWS_SIZE = 0.84;

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

/**
 * Creates a block, standing on the origin, that's a rabbit's outline seen along
 * z and a duck's seen along x. It's built in thin layers. Each layer is as wide
 * as the rabbit is at that height, and as deep as the duck is, so neither
 * outline can show in the other's shadow.
 */
export function createTwoShadowsGeometry(): Geometry3D {
    const parts = createMeshParts();
    const layerHeight = TWO_SHADOWS_SIZE / LAYER_COUNT;
    for (let layer = 0; layer < LAYER_COUNT; layer++) {
        const height = (layer + 0.5) / LAYER_COUNT;
        const colour: MeshColour = layer % 2 === 0 ? [0.72, 0.36, 0.17] : [0.80, 0.45, 0.23];
        for (const [west, east] of listSpans('rabbit', height)) {
            for (const [north, south] of listSpans('duck', height)) {
                parts.addBox(
                    [((west + east) / 2) * TWO_SHADOWS_SIZE, height * TWO_SHADOWS_SIZE, ((north + south) / 2) * TWO_SHADOWS_SIZE],
                    [(east - west) * TWO_SHADOWS_SIZE, layerHeight, (south - north) * TWO_SHADOWS_SIZE],
                    colour,
                );
            }
        }
    }
    return parts.createGeometry();
}

/** Creates one animal's shadow, black and see-through, with soft edges. It's 1 by 1, with a clear border of `SHADOW_BORDER` round the animal. */
export function createShadowTexture(animal: ShadowAnimal): Texture {
    const cells = new Uint8Array(SHADOW_PIXELS * SHADOW_PIXELS * 4);
    const looks = 5;
    for (let row = 0; row < SHADOW_PIXELS; row++) {
        for (let column = 0; column < SHADOW_PIXELS; column++) {
            // The share of the places close by that are in the shadow
            let hits = 0;
            for (let i = 0; i < looks * looks; i++) {
                const x = findShare(column + ((i % looks) / (looks - 1) - 0.5) * SOFTNESS);
                const y = 1 - findShare(row + (Math.floor(i / looks) / (looks - 1) - 0.5) * SOFTNESS);
                if (y >= 0 && isInside(animal, x - 0.5, y)) hits++;
            }
            cells[(row * SHADOW_PIXELS + column) * 4 + 3] = Math.round((hits / (looks * looks)) * SHADOW_STRENGTH * 255);
        }
    }
    return new Texture({
        source: new BufferImageSource({ resource: cells, width: SHADOW_PIXELS, height: SHADOW_PIXELS, format: 'rgba8unorm', alphaMode: 'premultiplied-alpha', scaleMode: 'linear' }),
    });
}

/** How much of a shadow's picture is a clear border, on each side. */
export const SHADOW_BORDER = 0.08;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LAYER_COUNT = 56;
/** How finely a layer's outline is measured. */
const COLUMN_COUNT = 160;
const SHADOW_PIXELS = 128;
/** How far a shadow's edge fades over, in its pixels, and how dark it is. */
const SOFTNESS = 3.5;
const SHADOW_STRENGTH = 0.5;

/** Turns a pixel of a shadow's picture into a share of the way across the animal. */
function findShare(pixel: number): number {
    return ((pixel + 0.5) / SHADOW_PIXELS - SHADOW_BORDER) / (1 - 2 * SHADOW_BORDER);
}

/** Lists the parts of an animal at a height from 0 to 1, each from one edge to the other, with 0 in the middle. */
function listSpans(animal: ShadowAnimal, height: number): (readonly [number, number])[] {
    const spans: (readonly [number, number])[] = [];
    let start: number | undefined;
    for (let i = 0; i <= COLUMN_COUNT; i++) {
        const x = i / COLUMN_COUNT - 0.5;
        const isIn = i < COLUMN_COUNT && isInside(animal, x, height);
        if (isIn && start === undefined) start = x;
        if (isIn || start === undefined) continue;
        spans.push([start, x]);
        start = undefined;
    }
    return spans;
}

/** Whether an animal's outline holds a place, with x from its middle and y up from the ground. Both are about 1 wide and just 1 tall. */
function isInside(animal: ShadowAnimal, x: number, y: number): boolean {
    if (y > 1) return false;
    if (animal === 'rabbit') {
        // Seen from the front, sitting up
        const side = Math.abs(x);
        return isInOval(x, y, 0, 0.21, 0.30, 0.235) || isInOval(side, y, 0.20, 0.05, 0.13, 0.055) || isInOval(x, y, 0, 0.50, 0.19, 0.17)
            || isInOval(side - 0.32 * (y - 0.6), y, 0.075, 0.80, 0.052, 0.205);
    }
    // Seen from the side, facing +x
    const isBody = isInOval(x, y, -0.07, 0.25, 0.36, 0.245);
    const isTail = x < -0.25 && y > 0.25 && y < 0.25 + 0.9 * (-0.25 - x) + 0.10 && x > -0.48 + 0.35 * Math.max(0, 0.42 - y);
    const isNeck = y > 0.3 && y < 0.8 && Math.abs(x - 0.17 - 0.05 * Math.sin((y - 0.3) * 7)) < 0.088;
    const isHead = isInOval(x, y, 0.19, 0.835, 0.145, 0.165);
    const isBeak = x > 0.27 && x < 0.49 && Math.abs(y - 0.80 + 0.10 * (x - 0.27)) < 0.062 - 0.13 * (x - 0.27);
    return isBody || isTail || isNeck || isHead || isBeak;
}

function isInOval(x: number, y: number, middleX: number, middleY: number, halfWidth: number, halfHeight: number): boolean {
    return ((x - middleX) / halfWidth) ** 2 + ((y - middleY) / halfHeight) ** 2 <= 1;
}
