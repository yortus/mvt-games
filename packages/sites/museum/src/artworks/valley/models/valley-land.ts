import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A river valley between mountains. It's a grid of heights, 1 unit apart. The
 * land repeats: each edge joins up with the one opposite, so a flight along
 * the valley never comes to an end. The water is level, at a height of 0.
 */
export interface ValleyLand {
    /** The height at each corner of the grid, a row at a time. Below 0, it's the river's bed. */
    readonly heights: Float32Array;
    /** Returns the height at any place, which can be past the edges of the grid. */
    readonly heightAt: (x: number, z: number) => number;
    /** Returns how far across the land the middle of the river is, `z` along it. */
    readonly riverAt: (z: number) => number;
}

/** How many corners the grid has, across the valley and along it. */
export const LAND_WIDTH = 256;
export const LAND_LENGTH = 512;
/** No mountain is higher than this. */
export const HIGHEST_LAND = 56;

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ValleyLandOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createValleyLand({ random }: ValleyLandOptions): ValleyLand {
    const bends = BENDS.map(({ reach, count }) => ({ reach: reach * random.between(0.8, 1.2), count, phase: random.between(0, 2 * Math.PI) }));
    const layers = createLayers(random);
    const heights = new Float32Array(LAND_WIDTH * LAND_LENGTH);
    fillHeights();
    return { heights, heightAt, riverAt };

    function heightAt(x: number, z: number): number {
        const column = Math.floor(x);
        const row = Math.floor(z);
        const partX = x - column;
        const partZ = z - row;
        const near = pickHeight(column, row) * (1 - partX) + pickHeight(column + 1, row) * partX;
        const far = pickHeight(column, row + 1) * (1 - partX) + pickHeight(column + 1, row + 1) * partX;
        return near * (1 - partZ) + far * partZ;
    }

    function pickHeight(column: number, row: number): number {
        // Both sizes are powers of 2, so this wraps round, for numbers below 0 as well
        return heights[(row & (LAND_LENGTH - 1)) * LAND_WIDTH + (column & (LAND_WIDTH - 1))];
    }

    function riverAt(z: number): number {
        let x = LAND_WIDTH / 2;
        for (let i = 0; i < bends.length; i++) x += bends[i].reach * Math.sin((z / LAND_LENGTH) * 2 * Math.PI * bends[i].count + bends[i].phase);
        return x;
    }

    function fillHeights(): void {
        for (let row = 0; row < LAND_LENGTH; row++) {
            const river = riverAt(row);
            for (let column = 0; column < LAND_WIDTH; column++) {
                const rough = findRoughness(layers, column, row);
                let away = Math.abs(column - river);
                away = Math.min(away, LAND_WIDTH - away);
                // The banks wander with the land, so the river widens into a lake here and there
                away += 9 * (Math.min(1, rough) - 0.6);
                const slopes = smoothstep(9, 78, away);
                const floor = 0.9 + 0.055 * away + 3 * rough;
                const mountain = slopes * (6 + 1.5 * HIGHEST_LAND * rough);
                const bank = smoothstep(4, 10, away);
                // The higher it is, the less each metre adds, so no peak is cut off flat
                heights[row * LAND_WIDTH + column] = RIVER_BED + (squash(floor + mountain) - RIVER_BED) * bank;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const RIVER_BED = -2.5;
/** How far the river bends to each side, and how many times along the valley. */
const BENDS = [{ reach: 20, count: 1 }, { reach: 9, count: 3 }, { reach: 3.5, count: 5 }];
/** How many layers of roughness there are, each half as large as the one before, and how large the first one's cells are. */
const LAYER_COUNT = 5;
const FIRST_CELL = 64;

/** One layer of roughness: a grid of slopes, each in a random direction, which blend into each other. */
interface Layer {
    readonly cellSize: number;
    readonly columns: number;
    readonly rows: number;
    /** Each corner's slope across and along, one after another. */
    readonly slopes: Float32Array;
}

function createLayers(random: Random): Layer[] {
    return Array.from({ length: LAYER_COUNT }, (_, i) => {
        const cellSize = FIRST_CELL / 2 ** i;
        const columns = LAND_WIDTH / cellSize;
        const rows = LAND_LENGTH / cellSize;
        const slopes = new Float32Array(columns * rows * 2);
        for (let corner = 0; corner < slopes.length; corner += 2) {
            const angle = random.between(0, 2 * Math.PI);
            slopes[corner] = Math.cos(angle);
            slopes[corner + 1] = Math.sin(angle);
        }
        return { cellSize, columns, rows, slopes };
    });
}

/**
 * Returns how rough the land is at a place, from 0 to about 1.2. In each
 * layer, the places where its numbers cross 0 make sharp ridges. A layer
 * adds the most where the one before it is high. So the peaks are jagged, and
 * the ground between them is smooth.
 */
function findRoughness(layers: readonly Layer[], column: number, row: number): number {
    // The place is pushed about first, so that the ridges bend
    const bendX = 16 * findBump(layers[1], column + 11, row + 5);
    const bendZ = 16 * findBump(layers[1], column + 7, row + 19);
    let sum = 0;
    let strength = 0.66;
    let weight = 1;
    for (let i = 0; i < layers.length; i++) {
        const ridge = 1 - Math.min(1, 2.1 * Math.abs(findBump(layers[i], column + bendX, row + bendZ)));
        const height = ridge * ridge * weight;
        sum += height * strength;
        weight = Math.min(1, 0.12 + 1.5 * height);
        strength *= 0.46;
    }
    return sum;
}

/** Returns a layer's own number at a place, from about -0.7 to 0.7. */
function findBump({ cellSize, columns, rows, slopes }: Layer, column: number, row: number): number {
    const x = column / cellSize;
    const z = row / cellSize;
    const cellX = Math.floor(x);
    const cellZ = Math.floor(z);
    const partX = x - cellX;
    const partZ = z - cellZ;
    // Both counts are powers of 2, so the layer wraps round
    const left = cellX & (columns - 1);
    const right = (cellX + 1) & (columns - 1);
    const near = (cellZ & (rows - 1)) * columns;
    const far = ((cellZ + 1) & (rows - 1)) * columns;
    const a = slopes[(near + left) * 2] * partX + slopes[(near + left) * 2 + 1] * partZ;
    const b = slopes[(near + right) * 2] * (partX - 1) + slopes[(near + right) * 2 + 1] * partZ;
    const c = slopes[(far + left) * 2] * partX + slopes[(far + left) * 2 + 1] * (partZ - 1);
    const d = slopes[(far + right) * 2] * (partX - 1) + slopes[(far + right) * 2 + 1] * (partZ - 1);
    const blendX = partX * partX * partX * (partX * (partX * 6 - 15) + 10);
    const blendZ = partZ * partZ * partZ * (partZ * (partZ * 6 - 15) + 10);
    return (a + (b - a) * blendX) * (1 - blendZ) + (c + (d - c) * blendX) * blendZ;
}

/** Returns a height that never reaches `HIGHEST_LAND`, close to the one that it's passed when that's low. */
function squash(height: number): number {
    return HIGHEST_LAND * (1 - Math.exp(-height / HIGHEST_LAND));
}

function smoothstep(from: number, to: number, value: number): number {
    const share = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return share * share * (3 - 2 * share);
}
