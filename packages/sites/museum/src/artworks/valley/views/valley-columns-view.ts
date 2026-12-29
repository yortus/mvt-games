import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type DetailLevel, LAND_LENGTH, LAND_WIDTH, type ValleyFlightModel } from '../models';
import { VIEW_REACH } from './create-valley-camera';
import { steerWithPointer } from './steer-with-pointer';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ValleyColumnsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag steers it. */
    readonly flight: ValleyFlightModel;
    /** How small its pixels are. */
    readonly detail: () => DetailLevel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws the valley a column of pixels at a time. Each column follows one line
 * over the land, from near to far. Whenever the land shows higher in the
 * picture than anything nearer did, it fills in the pixels between. Nothing
 * is ever painted over, which is what made it quick enough for a home
 * computer. The CPU works out every pixel here too.
 */
export function ValleyColumnsView({ flight, detail, width, height }: ValleyColumnsViewBindings): Container {
    const cells = new Uint8Array(MOST_COLUMNS * MOST_ROWS * 4).fill(255);
    const pixels = new Uint32Array(cells.buffer);
    const picture = createShaderPicture({
        name: 'valley-columns', width, height, pairs: ['uPixels'], grid: { columns: MOST_COLUMNS, rows: MOST_ROWS, cells }, fragment: FRAGMENT,
    });
    steerWithPointer(picture.view, width, flight);
    const grain = createGrain();
    // Colours are three numbers from 0 to 255
    const zenith: Colour = [0, 0, 0];
    const horizon: Colour = [0, 0, 0];
    const sunlight: Colour = [0, 0, 0];
    const shadow: Colour = [0, 0, 0];
    let columns = 0;
    let rows = 0;
    let red = 0;
    let green = 0;
    let blue = 0;

    setRefresh(picture.view, () => {
        const size = PIXEL_SIZES[detail()];
        columns = MOST_COLUMNS / size;
        rows = MOST_ROWS / size;
        mixDaylight();
        for (let column = 0; column < columns; column++) drawColumn(column);
        picture.setPair('uPixels', columns, rows);
        picture.apply();
        picture.resendGrid();
    });
    return picture.view;

    function mixDaylight(): void {
        const sunHeight = flight.sun[1];
        const day = share(sunHeight, 0.05, 0.42);
        const dawn = share(sunHeight, -0.1, 0.1);
        for (let i = 0; i < 3; i++) {
            zenith[i] = blend(blend(NIGHT.zenith[i], DAWN.zenith[i], dawn), DAY.zenith[i], day);
            horizon[i] = blend(blend(NIGHT.horizon[i], DAWN.horizon[i], dawn), DAY.horizon[i], day);
            sunlight[i] = blend(blend(NIGHT.sunlight[i], DAWN.sunlight[i], dawn), DAY.sunlight[i], day);
            shadow[i] = blend(blend(NIGHT.shadow[i], DAWN.shadow[i], dawn), DAY.shadow[i], day);
        }
    }

    function drawColumn(column: number): void {
        const { land, x, y, z, heading, pitch, bank, sun, windSeconds } = flight;
        const scale = rows / 2 / VIEW_REACH;
        const across = (column + 0.5 - columns / 2) / scale;
        const stepX = Math.sin(heading) + Math.cos(heading) * across;
        const stepZ = Math.cos(heading) - Math.sin(heading) * across;
        // Leaning is done by sliding each column up or down, which was a common trick
        const middle = rows / 2 + (Math.tan(pitch) + Math.tan(bank) * -across) * scale;
        const hazeReach = 210 - 130 * flight.haze;
        let top = rows;
        for (let depth = 2; depth < FARTHEST && top > 0; depth += 0.25 + depth * 0.014) {
            const atX = x + stepX * depth;
            const atZ = z + stepZ * depth;
            const height = land.heightAt(atX, atZ);
            const shown = Math.max(0, height);
            const row = Math.max(0, Math.ceil(middle + ((y - shown) / depth) * scale));
            if (row >= top) continue;
            if (height <= 0) paintWater(atX, atZ, windSeconds);
            else paintLand(atX, atZ, height);
            const haze = Math.round(8 * (1 - Math.exp(-((depth / hazeReach) ** 2)))) / 8;
            const packed = pack(blend(red, horizon[0], haze), blend(green, horizon[1], haze), blend(blue, horizon[2], haze));
            for (let each = row; each < top; each++) pixels[each * MOST_COLUMNS + column] = packed;
            top = row;
        }
        // Whatever is left above the land is sky
        const sunDepth = sun[0] * Math.sin(heading) + sun[2] * Math.cos(heading);
        const sunColumn = columns / 2 + ((sun[0] * Math.cos(heading) - sun[2] * Math.sin(heading)) / sunDepth) * scale;
        const sunRow = middle - (sun[1] / sunDepth) * scale;
        for (let row = 0; row < top; row++) {
            const up = Math.max(0, Math.min(1, (middle - row) / (rows * 0.62)));
            // Two shades at a time, in a pattern that the eye blends
            const level = Math.min(1, Math.floor(up * SKY_LEVELS + DITHER[(row & 3) * 4 + (column & 3)]) / SKY_LEVELS);
            const fromSun = sunDepth > 0.1 ? Math.hypot(column + 0.5 - sunColumn, row + 0.5 - sunRow) / rows : 9;
            const glow = fromSun < 0.052 ? 1 : 0.4 * Math.floor(4 * Math.max(0, 1 - fromSun / 0.32) + DITHER[(row & 3) * 4 + (column & 3)] - 0.5) / 4;
            pixels[row * MOST_COLUMNS + column] = pack(
                blend(blend(horizon[0], zenith[0], level), 255, glow),
                blend(blend(horizon[1], zenith[1], level), 236, glow),
                blend(blend(horizon[2], zenith[2], level), 176, glow),
            );
        }
    }

    function paintWater(x: number, z: number, windSeconds: number): void {
        const ripple = grain[((Math.floor(z * 2 + windSeconds * 3) & 63) * 64) + (Math.floor(x * 2 + windSeconds) & 63)];
        const shine = 0.62 + (ripple > 0.8 ? 0.3 : 0.12 * ripple);
        red = 0.25 * zenith[0] + 0.55 * shine * horizon[0];
        green = 0.35 * zenith[1] + 0.55 * shine * horizon[1];
        blue = 0.5 * zenith[2] + 0.55 * shine * horizon[2];
    }

    /** Picks the land's own colour by its height, and lights it by how it faces the sun. */
    function paintLand(x: number, z: number, height: number): void {
        const { heights } = flight.land;
        const cellX = Math.floor(x);
        const cellZ = Math.floor(z);
        const row = (cellZ & (LAND_LENGTH - 1)) * LAND_WIDTH;
        const nextRow = ((cellZ + 1) & (LAND_LENGTH - 1)) * LAND_WIDTH;
        const here = heights[row + (cellX & (LAND_WIDTH - 1))];
        const riseX = heights[row + ((cellX + 1) & (LAND_WIDTH - 1))] - here;
        const riseZ = heights[nextRow + (cellX & (LAND_WIDTH - 1))] - here;
        const { sun } = flight;
        const slope = Math.sqrt(1 + riseX * riseX + riseZ * riseZ);
        const facing = (sun[1] - sun[0] * riseX - sun[2] * riseZ) / slope;
        // Sixteen shades from dark to light
        const light = Math.floor(16 * Math.max(0, Math.min(1, facing))) / 16;
        const speck = grain[(cellZ & 63) * 64 + (cellX & 63)];
        const band = findBand(height + 5 * (speck - 0.5) + (slope - 1.4) * 6);
        const own = 0.82 + 0.36 * speck;
        red = Math.min(255, (own * band[0] * (shadow[0] + sunlight[0] * light)) / 255);
        green = Math.min(255, (own * band[1] * (shadow[1] + sunlight[1] * light)) / 255);
        blue = Math.min(255, (own * band[2] * (shadow[2] + sunlight[2] * light)) / 255);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Colour = [red: number, green: number, blue: number];

/** The most pixels that the picture has, and how many of those go to one of its own along each side. */
const MOST_COLUMNS = 320;
const MOST_ROWS = 200;
const PIXEL_SIZES: Readonly<Record<DetailLevel, number>> = { low: 4, medium: 2, high: 1 };
const FARTHEST = 170;
const SKY_LEVELS = 9;
/** How far each pixel in a block of 4 by 4 is pushed toward the next shade up. */
const DITHER: readonly number[] = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((each) => (each + 0.5) / 16);

interface Daylight {
    readonly zenith: Readonly<Colour>;
    readonly horizon: Readonly<Colour>;
    readonly sunlight: Readonly<Colour>;
    readonly shadow: Readonly<Colour>;
}

const NIGHT: Daylight = { zenith: [10, 10, 36], horizon: [44, 32, 70], sunlight: [30, 30, 60], shadow: [40, 42, 78] };
const DAWN: Daylight = { zenith: [58, 72, 128], horizon: [236, 158, 104], sunlight: [250, 160, 96], shadow: [86, 76, 104] };
const DAY: Daylight = { zenith: [44, 104, 196], horizon: [176, 212, 236], sunlight: [226, 214, 178], shadow: [66, 78, 104] };

/** The land's own colours, each up to a height: sand, meadow, wood, moor, rock and snow. */
const BANDS: readonly { readonly top: number; readonly colour: Readonly<Colour> }[] = [
    { top: 0.7, colour: [214, 190, 138] },
    { top: 7, colour: [112, 158, 62] },
    { top: 17, colour: [58, 104, 48] },
    { top: 25, colour: [128, 118, 70] },
    { top: 35, colour: [138, 122, 108] },
    { top: Infinity, colour: [244, 246, 255] },
];

function findBand(height: number): Readonly<Colour> {
    let i = 0;
    while (height > BANDS[i].top) i++;
    return BANDS[i].colour;
}

/** Creates a square of specks, 64 to a side, which repeats across the land. */
function createGrain(): Float32Array {
    return Float32Array.from({ length: 64 * 64 }, (_, i) => {
        const wave = Math.sin(i * 127.1 + 11.7) * 43758.5453;
        return wave - Math.floor(wave);
    });
}

function blend(from: number, to: number, share: number): number {
    return from + (to - from) * share;
}

/** Returns how far a value is from one number to another, from 0 to 1. */
function share(value: number, from: number, to: number): number {
    return Math.max(0, Math.min(1, (value - from) / (to - from)));
}

/** Packs a colour as the grid stores it, with red first. */
function pack(red: number, green: number, blue: number): number {
    return (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
}

const FRAGMENT = `
vec3 paint(vec2 at) {
    return texelFetch(uGrid, ivec2(min(at, 0.99999) * uPixels), 0).rgb;
}
`;
