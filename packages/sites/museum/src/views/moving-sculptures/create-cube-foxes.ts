// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A fox made of cubes of one size. */
export interface CubeFox {
    /** How many cubes there are along each side of the space that it sits in. */
    readonly count: number;
    /** How long a cube's side is, in metres. */
    readonly side: number;
    /** Red, green and blue for each cube, as amounts of light from 0 to 1, or -1 where there isn't one. */
    readonly colours: Float32Array;
}

/** The space that the fox sits in is this wide, tall and deep, in metres. Its floor is at a height of 0, and its middle is over the origin. */
export const FOX_SPACE = 1;

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CubeFoxesOptions {
    /** How many sizes of cube to make it from. */
    readonly sizeCount: number;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Makes the fox out of cubes of several sizes, the largest first. Each size
 * is half the one before. The smallest cubes follow its real shape. A larger
 * cube is there if enough of the smallest ones inside it are, and has their
 * average colour.
 */
export function createCubeFoxes({ sizeCount }: CubeFoxesOptions): CubeFox[] {
    const count = LARGEST_COUNT * 2 ** (sizeCount - 1);
    const side = FOX_SPACE / count;
    const colours = new Float32Array(count ** 3 * 3).fill(-1);
    forEachPlace(count, (place, column, layer, row) => {
        const colour = findColour((column + 0.5) * side - FOX_SPACE / 2, (layer + 0.5) * side, (row + 0.5) * side - FOX_SPACE / 2);
        if (colour !== undefined) colours.set(colour, place * 3);
    });
    const finest: CubeFox = { count, side, colours };
    return Array.from({ length: sizeCount }, (_, i) => (i === sizeCount - 1 ? finest : gather(finest, LARGEST_COUNT * 2 ** i)));
}

/** Returns which place in a space of `count` cubes a side is at a column (to the east), a layer (up) and a row (to the south). */
export function findCubePlace(count: number, column: number, layer: number, row: number): number {
    return (layer * count + row) * count + column;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many of the largest cubes fit along a side. */
const LARGEST_COUNT = 4;
/** How much of a larger cube the smallest ones have to fill for it to be there. */
const LEAST_FILLED = 0.33;

type Triple = readonly [number, number, number];

const ORANGE: Triple = [0.78, 0.2, 0.035];
const RUST: Triple = [0.5, 0.1, 0.02];
const CREAM: Triple = [0.9, 0.8, 0.64];
const DARK: Triple = [0.035, 0.025, 0.03];

function forEachPlace(count: number, use: (place: number, column: number, layer: number, row: number) => void): void {
    for (let layer = 0; layer < count; layer++) {
        for (let row = 0; row < count; row++) {
            for (let column = 0; column < count; column++) use(findCubePlace(count, column, layer, row), column, layer, row);
        }
    }
}

/** Makes a fox of larger cubes from the one with the smallest. */
function gather(finest: CubeFox, count: number): CubeFox {
    const share = finest.count / count;
    const sums = new Float32Array(count ** 3 * 3);
    const filled = new Float32Array(count ** 3);
    forEachPlace(finest.count, (place, column, layer, row) => {
        if (finest.colours[place * 3] < 0) return;
        const larger = findCubePlace(count, Math.floor(column / share), Math.floor(layer / share), Math.floor(row / share));
        filled[larger]++;
        for (let part = 0; part < 3; part++) sums[larger * 3 + part] += finest.colours[place * 3 + part];
    });
    const colours = sums.map((sum, i) => {
        const cubes = filled[Math.floor(i / 3)];
        return cubes < LEAST_FILLED * share ** 3 ? -1 : sum / cubes;
    });
    return { count, side: FOX_SPACE / count, colours };
}

/** Returns the fox's colour at a place inside it, or undefined outside. It sits up and faces east, with its tail round its left side. */
function findColour(x: number, y: number, z: number): Triple | undefined {
    const across = Math.abs(z);
    // Above its haunches there's nothing out here, and that's most of the space
    if (y > 0.36 && (across > 0.2 || x < -0.32)) return undefined;
    // The ears, which are dark at the tips and inside
    if (isInRod(x, y, across, [0.05, 0.82, 0.085], 0.062, [0.02, 0.985, 0.12], 0.012)) return y > 0.93 || (x > 0.055 && across > 0.06 && across < 0.12) ? DARK : ORANGE;
    if (isInRod(x, y, z, [0.17, 0.69, 0], 0.075, [0.35, 0.655, 0], 0.028)) return x > 0.335 ? DARK : y < 0.685 ? CREAM : ORANGE;
    if (isInBall(x, y, across, [0.09, 0.735, 0], [0.14, 0.125, 0.155])) {
        if (Math.hypot(y - 0.755, across - 0.075) < 0.021 && x > 0.12) return DARK;
        return y < 0.70 && x > 0.05 ? CREAM : ORANGE;
    }
    if (isInRod(x, y, z, [0.03, 0.48, 0], 0.125, [0.06, 0.66, 0], 0.1)) return x > 0.07 && across < 0.09 ? CREAM : ORANGE;
    if (isInRod(x, y, across, [0.12, 0.42, 0.068], 0.055, [0.165, 0.02, 0.072], 0.042) || isInBall(x, y, across, [0.195, 0.02, 0.072], [0.065, 0.045, 0.045])) return y < 0.2 ? DARK : ORANGE;
    if (isInRod(x, y, z, [-0.13, 0.2, 0], 0.19, [0.03, 0.5, 0], 0.125)) return x > 0.075 + 0.1 * (0.5 - y) && across < 0.075 ? CREAM : x < -0.2 + 0.35 * y ? RUST : ORANGE;
    if (isInBall(x, y, across, [-0.1, 0.17, 0.14], [0.19, 0.17, 0.1])) return ORANGE;
    if (isInRod(x, y, across, [-0.02, 0.03, 0.19], 0.045, [0.1, 0.028, 0.19], 0.042)) return DARK;
    for (let i = 0; i < TAIL.length - 1; i++) {
        const [from, to] = [TAIL[i], TAIL[i + 1]];
        if (isInRod(x, y, z, from.at, from.radius, to.at, to.radius)) return i === TAIL.length - 2 ? CREAM : i === 0 ? RUST : ORANGE;
    }
    return undefined;
}

const TAIL: readonly { readonly at: Triple; readonly radius: number }[] = [
    { at: [-0.3, 0.09, -0.02], radius: 0.05 }, { at: [-0.33, 0.1, -0.2], radius: 0.075 }, { at: [-0.18, 0.1, -0.35], radius: 0.1 },
    { at: [0.04, 0.1, -0.36], radius: 0.095 }, { at: [0.22, 0.09, -0.27], radius: 0.03 },
];

function isInBall(x: number, y: number, z: number, middle: Triple, radii: Triple): boolean {
    return ((x - middle[0]) / radii[0]) ** 2 + ((y - middle[1]) / radii[1]) ** 2 + ((z - middle[2]) / radii[2]) ** 2 < 1;
}

/** Whether a place is in a rod with round ends, whose radius goes from one size to another along it. */
function isInRod(x: number, y: number, z: number, from: Triple, fromRadius: number, to: Triple, toRadius: number): boolean {
    const [alongX, alongY, alongZ] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const part = Math.max(0, Math.min(1, ((x - from[0]) * alongX + (y - from[1]) * alongY + (z - from[2]) * alongZ) / (alongX ** 2 + alongY ** 2 + alongZ ** 2)));
    return Math.hypot(x - from[0] - part * alongX, y - from[1] - part * alongY, z - from[2] - part * alongZ) < fromRadius + (toRadius - fromRadius) * part;
}
