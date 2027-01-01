import { findNoise } from '../../shared';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The picture's size, in squares. */
export const SUNSET_COLUMNS = 160;
export const SUNSET_ROWS = 120;

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Paints an evening on a lake in as many colours as it takes: red, green and blue for each square, from 0 to 1, a row at a time from the top. */
export function paintSunset(): Float32Array {
    const picture = new Float32Array(SUNSET_COLUMNS * SUNSET_ROWS * 3);
    for (let row = 0; row < SUNSET_ROWS; row++) {
        for (let column = 0; column < SUNSET_COLUMNS; column++) {
            picture.set(paintPlace(column + 0.5, row + 0.5).map((each) => Math.max(0, Math.min(1, each))), (row * SUNSET_COLUMNS + column) * 3);
        }
    }
    return picture;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Colour = readonly [red: number, green: number, blue: number];

const SHORE = 74;
const SUN = { x: 104, y: 58, radius: 9 } as const;
/** The boat's mast, and how high up the picture its sails reach. */
const BOAT = { x: 50, y: 88, height: 40 } as const;

function paintPlace(x: number, y: number): Colour {
    return paintBoat(x, y) ?? (y < SHORE ? paintLand(x, y) : paintWater(x, y));
}

/** The sky, with the hills in front of it. */
function paintLand(x: number, y: number): Colour {
    let colour = paintSky(x, y);
    // Three rows of hills, each nearer and darker than the last
    const ridges: readonly (readonly [top: number, colour: Colour])[] = [
        [60 - 16 * findNoise(x / 30 + 2, 1) - 3 * findNoise(x / 6, 2), [0.60, 0.33, 0.45]],
        [67 - 15 * findNoise(x / 24 + 11, 3) - 3 * findNoise(x / 5, 4), [0.36, 0.20, 0.38]],
        [74 - 7 * findNoise(x / 13 + 5, 5) - 4 * findNoise(x / 2.4, 6) + 0.03 * Math.abs(x - 90), [0.15, 0.10, 0.22]],
    ];
    ridges.forEach(([top, shade], i) => {
        if (y < top) return;
        // Mist gathers at the foot of each one
        const mist = Math.min(1, (y - top) / 17) * [0.5, 0.35, 0.1][i];
        colour = mix(shade, [0.98, 0.56, 0.42], mist);
    });
    return colour;
}

function paintSky(x: number, y: number): Colour {
    const height = y / SHORE;
    let colour = height < 0.45 ? mix([0.12, 0.13, 0.36], [0.55, 0.25, 0.52], height / 0.45) : mix([0.55, 0.25, 0.52], [1.0, 0.66, 0.36], (height - 0.45) / 0.55);
    const away = Math.hypot(x - SUN.x, y - SUN.y);
    colour = mix(colour, [1.0, 0.86, 0.55], 0.75 * Math.exp(-away / 17));
    // Long clouds, lit from below
    const cloud = findNoise(x / 26 + 4, y / 5) * 0.65 + findNoise(x / 9, y / 2.4 + 7) * 0.35;
    const under = findNoise(x / 26 + 4, (y + 2) / 5) * 0.65 + findNoise(x / 9, (y + 2) / 2.4 + 7) * 0.35;
    const cover = smooth((cloud - 0.52) / 0.16) * smooth((66 - y) / 16);
    colour = mix(colour, mix([0.34, 0.18, 0.42], [1.0, 0.55, 0.38], Math.max(0, Math.min(1, 0.45 + 5 * (cloud - under) + 0.35 * height))), 0.85 * cover);
    return away < SUN.radius ? [1.0, 0.95, 0.74] : colour;
}

/** The lake shows what's above it upside down, broken up by the waves, which look larger toward the bottom. */
function paintWater(x: number, y: number): Colour {
    const deep = (y - SHORE) / (SUNSET_ROWS - SHORE);
    const wave = findNoise(x / (3 + 16 * deep), y / (0.7 + 1.9 * deep) + 30) - 0.5;
    const above = SHORE - (y - SHORE) * 1.35 + wave * (3 + 24 * deep);
    let colour = paintLand(x + wave * 9 * deep, Math.max(0, Math.min(SHORE - 0.5, above)));
    colour = mix(colour, [0.10, 0.13, 0.34], 0.22 + 0.42 * deep);
    // The sun's path across the water
    const path = Math.exp(-(((x - SUN.x) / (5 + 13 * deep)) ** 2));
    return mix(colour, [1.0, 0.80, 0.48], 0.85 * path * smooth((wave + 0.14) / 0.2));
}

/** A small boat with two sails, and its reflection, or undefined where there's only lake and sky. */
function paintBoat(x: number, y: number): Colour | undefined {
    if (y > BOAT.y + 4) {
        const deep = y - BOAT.y - 4;
        const wave = 5 * (findNoise(x / 6, y / 1.4 + 90) - 0.5) * Math.min(1, deep / 6);
        const reflected = deep < 27 ? paintBoat(x + wave, BOAT.y + 3.5 - deep * 1.4) : undefined;
        return reflected === undefined ? undefined : mix(reflected, [0.13, 0.12, 0.30], 0.45);
    }
    const across = x - BOAT.x;
    const up = BOAT.y - y;
    // The hull, which comes to a point at each end
    if (up <= 0) return across > -13 - up * 0.6 && across < 17 + up * 1.6 ? mix([0.42, 0.17, 0.16], [0.12, 0.06, 0.14], -up / 4) : undefined;
    if (Math.abs(across) < 0.7 && up < BOAT.height + 1) return [0.20, 0.11, 0.16];
    const share = up / BOAT.height;
    if (up < 2.5 || share > 1) return undefined;
    // The mainsail behind the mast, and the jib in front of it, with the light coming through them
    if (across < -1 && across > -13 * (1 - share) ** 0.85) return mix([0.96, 0.62, 0.40], [0.72, 0.30, 0.34], -across / 13 + 0.25 * share);
    if (across > 1 && across < 15.5 * (1 - share * 1.08)) return mix([1.0, 0.86, 0.62], [0.90, 0.50, 0.38], across / 15);
    return undefined;
}

function mix(from: Colour, to: Colour, share: number): Colour {
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, from[2] + (to[2] - from[2]) * share];
}

function smooth(share: number): number {
    const part = Math.max(0, Math.min(1, share));
    return part * part * (3 - 2 * part);
}
