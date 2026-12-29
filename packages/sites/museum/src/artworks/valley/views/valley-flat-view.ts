import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createTrianglesPicture } from '../../shared';
import type { DetailLevel, ValleyFlightModel } from '../models';
import { createValleyCamera, VIEW_REACH } from './create-valley-camera';
import { steerWithPointer } from './steer-with-pointer';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ValleyFlatViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag steers it. */
    readonly flight: ValleyFlightModel;
    /** How small the triangles are. */
    readonly detail: () => DetailLevel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws the valley as solid triangles, each in one of a few flat colours. It
 * paints the farthest first, and each nearer one over it. That's what hides
 * the hills behind other hills.
 */
export function ValleyFlatView({ flight, detail, width, height }: ValleyFlatViewBindings): Container {
    const camera = createValleyCamera(flight);
    const triangles = createTrianglesPicture({ triangleCount: 2 * MOST_ACROSS * MOST_ACROSS + 32 });
    const view = new Container({ children: [triangles.view] });
    // Triangles reach past the edges of the picture, and only what's inside it can be pressed
    view.hitArea = { contains: (x, y) => x >= 0 && y >= 0 && x < width && y < height };
    steerWithPointer(view, width, flight);

    const heights = new Float32Array(MOST_ACROSS * MOST_ACROSS);
    const cornerX = new Float32Array(MOST_ACROSS * MOST_ACROSS);
    const cornerY = new Float32Array(MOST_ACROSS * MOST_ACROSS);
    const cornerDepth = new Float32Array(MOST_ACROSS * MOST_ACROSS);
    const scale = height / 2 / VIEW_REACH;
    let across = 0;
    let gap = 0;
    let palette = PALETTES[0];

    setRefresh(view, () => {
        camera.aim();
        palette = PALETTES[findPalette(flight.sun[1])];
        triangles.clear();
        addSky();
        placeCorners();
        addLand();
        triangles.apply();
    });
    return view;

    /** Adds a flat sky, a paler band along the horizon, and the sun. */
    function addSky(): void {
        const { forward, right, up } = camera;
        addRectangle(0, 0, width, height, palette.sky);
        // The horizon is where the view is level, and it leans as the flight banks
        const lean = -right[1] / up[1];
        const middle = height / 2 + (forward[1] / up[1]) * scale;
        const band = height * 0.13;
        const leftY = middle - (lean * width) / 2;
        const rightY = middle + (lean * width) / 2;
        triangles.addTriangle(0, leftY - band, width, rightY - band, width, height * 2, palette.skyLow);
        triangles.addTriangle(0, leftY - band, width, height * 2, 0, height * 2, palette.skyLow);
        const [x, y, z] = flight.sun;
        const depth = x * forward[0] + y * forward[1] + z * forward[2];
        if (depth < 0.1) return;
        const sunX = width / 2 + ((x * right[0] + y * right[1] + z * right[2]) / depth) * scale;
        const sunY = height / 2 - ((x * up[0] + y * up[1] + z * up[2]) / depth) * scale;
        const radius = height * 0.06;
        for (let i = 0; i < SUN_SIDES; i++) {
            const a = (i / SUN_SIDES) * 2 * Math.PI;
            const b = ((i + 1) / SUN_SIDES) * 2 * Math.PI;
            triangles.addTriangle(sunX, sunY, sunX + Math.cos(a) * radius, sunY + Math.sin(a) * radius, sunX + Math.cos(b) * radius, sunY + Math.sin(b) * radius, palette.sun);
        }
    }

    function placeCorners(): void {
        const { forward, right, up } = camera;
        gap = GAPS[detail()];
        across = 2 * Math.floor(REACH / gap) + 1;
        const firstX = (Math.round(flight.x / gap) - (across - 1) / 2) * gap;
        const firstZ = (Math.round(flight.z / gap) - (across - 1) / 2) * gap;
        for (let row = 0; row < across; row++) {
            for (let column = 0; column < across; column++) {
                const corner = row * across + column;
                const landX = firstX + column * gap;
                const landZ = firstZ + row * gap;
                const landY = Math.max(0, flight.land.heightAt(landX, landZ));
                heights[corner] = landY;
                const x = landX - flight.x;
                const y = landY - flight.y;
                const z = landZ - flight.z;
                const depth = x * forward[0] + y * forward[1] + z * forward[2];
                cornerDepth[corner] = depth;
                if (depth < NEAREST) continue;
                cornerX[corner] = width / 2 + ((x * right[0] + y * right[1] + z * right[2]) / depth) * scale;
                cornerY[corner] = height / 2 - ((x * up[0] + y * up[1] + z * up[2]) / depth) * scale;
            }
        }
    }

    /** Adds the squares of land from the edges in toward the flight, which is in the middle. So each is nearer than any that it covers. */
    function addLand(): void {
        const middle = (across - 1) / 2;
        for (let far = middle; far > 0; far--) {
            for (let side = middle; side > 0; side--) {
                addSquare(middle + far - 1, middle - side);
                addSquare(middle + far - 1, middle + side - 1);
                addSquare(middle - far, middle - side);
                addSquare(middle - far, middle + side - 1);
            }
        }
    }

    function addSquare(row: number, column: number): void {
        const a = row * across + column;
        const b = a + 1;
        const c = a + across;
        const d = c + 1;
        addLandTriangle(a, b, c, heights[b] - heights[a], heights[c] - heights[a]);
        addLandTriangle(b, d, c, heights[d] - heights[c], heights[d] - heights[b]);
    }

    /** Adds a triangle of land, from its corners, and how far it rises to the right and along the valley. */
    function addLandTriangle(a: number, b: number, c: number, riseX: number, riseZ: number): void {
        if (cornerDepth[a] < NEAREST || cornerDepth[b] < NEAREST || cornerDepth[c] < NEAREST) return;
        const highest = Math.max(heights[a], heights[b], heights[c]);
        const steep = Math.sqrt(riseX * riseX + riseZ * riseZ) / gap;
        const isWater = (heights[a] === 0 ? 1 : 0) + (heights[b] === 0 ? 1 : 0) + (heights[c] === 0 ? 1 : 0) >= 2;
        const tones = isWater ? palette.water : highest > SNOW_HEIGHT && steep < 1.5 ? palette.snow : steep > 0.95 ? palette.rock : palette.grass;
        // Which way it faces, against the sun, in three steps
        const { sun } = flight;
        const facing = (sun[1] * gap - sun[0] * riseX - sun[2] * riseZ) / Math.sqrt(gap * gap + riseX * riseX + riseZ * riseZ);
        const tone = isWater ? 1 : facing > 0.55 ? 2 : facing > 0.2 ? 1 : 0;
        triangles.addTriangle(cornerX[a], cornerY[a], cornerX[b], cornerY[b], cornerX[c], cornerY[c], tones[tone]);
    }

    function addRectangle(left: number, top: number, right: number, bottom: number, colour: number): void {
        triangles.addTriangle(left, top, right, top, right, bottom, colour);
        triangles.addTriangle(left, top, right, bottom, left, bottom, colour);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the land reaches, and how large its squares are, in its own units. */
const REACH = 128;
const GAPS: Readonly<Record<DetailLevel, number>> = { low: 14, medium: 7, high: 4 };
const MOST_ACROSS = 2 * Math.floor(REACH / GAPS.high) + 1;
const NEAREST = 0.5;
const SNOW_HEIGHT = 31;
const SUN_SIDES = 10;

/** Three tones of one colour: in shade, half lit and lit. */
type Tones = readonly [number, number, number];

interface Palette {
    readonly sky: number;
    readonly skyLow: number;
    readonly sun: number;
    readonly water: Tones;
    readonly grass: Tones;
    readonly rock: Tones;
    readonly snow: Tones;
}

/** The sixteen or so colours of night, of dawn and dusk, and of day. A computer of the time changed the whole picture by swapping one set for another. */
const PALETTES: readonly Palette[] = [
    {
        sky: 0x101038, skyLow: 0x402860, sun: 0xf07040, water: [0x181850, 0x202868, 0x3040a0],
        grass: [0x102830, 0x183840, 0x285048], rock: [0x282040, 0x403050, 0x604868], snow: [0x485090, 0x6870b0, 0x98a0d0],
    },
    {
        sky: 0x4060a8, skyLow: 0xf0a070, sun: 0xffe080, water: [0x304890, 0x5868b0, 0xe0a080],
        grass: [0x204838, 0x487040, 0xa09040], rock: [0x483850, 0x886058, 0xd08858], snow: [0x7078b0, 0xd0a0b0, 0xf8e0b0],
    },
    {
        sky: 0x4090e0, skyLow: 0x90c8f8, sun: 0xfff8c0, water: [0x2058b0, 0x3070d0, 0x60a0f0],
        grass: [0x206030, 0x389038, 0x68b840], rock: [0x605048, 0x907860, 0xc0a888], snow: [0x90a8d0, 0xc8d8f0, 0xffffff],
    },
];

/** Returns which palette suits the sun's height. */
function findPalette(sunHeight: number): number {
    if (sunHeight < 0.03) return 0;
    return sunHeight < 0.24 ? 1 : 2;
}
