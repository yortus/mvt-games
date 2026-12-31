import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createPixelPicture, findNoise, mixColours, pickHeight, pickShade, spreadColours } from '../../shared';
import { FIRE_COLUMNS, FIRE_ROWS, type FireModel, HOTTEST } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FireViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch sets light to a place. */
    readonly model: FireModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the fire over a clearing in a wood, which its light reaches. */
export function FireView({ model, width, height }: FireViewBindings): Container {
    const clearing = drawClearing();
    const squares = new Uint8Array(FIRE_COLUMNS * FIRE_ROWS);
    const picture = createPixelPicture({ name: 'fire', width, height, columns: FIRE_COLUMNS, rows: FIRE_ROWS, colourCount: FLAME_SHADES + CLEARING.length });
    FLAMES.forEach((colour, i) => picture.setColour(i, colour));
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    const ignite = (x: number, y: number): void => model.ignite((x / width) * FIRE_COLUMNS, (y / height) * FIRE_ROWS);
    listenToPointer({ target: view, onPressed: ignite, onMoved: ignite });
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            const { heats } = model;
            for (let i = 0; i < squares.length; i++) {
                const shade = Math.floor((heats[i] / HOTTEST) * (FLAME_SHADES - 0.01));
                // The coolest shades can't be seen. The stones and the front log stand before the fire.
                const isInFront = clearing[i] >= FLAME_SHADES + FIRST_IN_FRONT;
                squares[i] = shade < 3 || isInFront || isGroundInFront(i % FIRE_COLUMNS, Math.floor(i / FIRE_COLUMNS)) ? clearing[i] : shade;
            }
            picture.setSquares(squares);
            for (let i = 0; i < CLEARING.length; i++) picture.setColour(FLAME_SHADES + i, mixColours(CLEARING[i][0], CLEARING[i][1], Math.min(1, model.light)));
        }
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FLAME_SHADES = 36;
const FLAMES = spreadColours([0x0a0510, 0x3a0a18, 0x7d1414, 0xc42a10, 0xee5a12, 0xfb8f1e, 0xffc23c, 0xffe57a, 0xfff8d6], FLAME_SHADES);

/** The colours of the clearing, each by night and by the light of the fire. */
const CLEARING: readonly (readonly [dark: number, lit: number])[] = [
    // The sky, from the top down, and a star
    [0x070a1c, 0x0a0c20], [0x0a1026, 0x10122a], [0x0f1832, 0x1b1a36], [0x15213f, 0x2a2140], [0xb8c4e8, 0xb8c4e8],
    // The trees behind, from the darkest to the ones that catch the light
    [0x04060f, 0x080710], [0x060914, 0x24131a], [0x080c18, 0x54271c], [0x0a0f1c, 0x8a4622],
    // The ground
    [0x06080f, 0x150d12], [0x080a12, 0x2b1816], [0x0a0d16, 0x4d2a1a], [0x0d1019, 0x7a4522], [0x10131c, 0xa8682e],
    // What stands in front of the fire: the logs' shades, then the stones'
    [0x050509, 0x1c0f0e], [0x08080d, 0x43211a], [0x0c0b10, 0x7a4024], [0x100e13, 0xb8662c],
    [0x07080d, 0x241a1e], [0x0b0c12, 0x4f3a38], [0x101118, 0x8a6650], [0x15171e, 0xc99a6c],
];
const [SKY, STAR, TREES, GROUND, LOGS, STONES] = [0, 4, 5, 9, 14, 18];
const FIRST_IN_FRONT = LOGS;

function drawClearing(): Uint8Array {
    const squares = new Uint8Array(FIRE_COLUMNS * FIRE_ROWS);
    for (let row = 0; row < FIRE_ROWS; row++) {
        for (let column = 0; column < FIRE_COLUMNS; column++) squares[row * FIRE_COLUMNS + column] = FLAME_SHADES + pickPlace(column, row);
    }
    return squares;
}

function pickPlace(column: number, row: number): number {
    const out = Math.abs(column + 0.5 - FIRE_COLUMNS / 2);
    // How well the fire lights a place on the ground
    const near = Math.max(0, 1 - Math.hypot(out / 78, (row - 118) / 24));
    return pickStone(column, row) ?? pickLog(column, row) ?? (row > 106 + 2 * findNoise(column / 9, 3)
        ? GROUND + pickShade(near + 0.35 * (findNoise(column / 3, row / 1.5) - 0.5), 5, column, row)
        : pickTree(column, row, out) ?? pickSky(column, row));
}

function pickSky(column: number, row: number): number {
    if (row < 70 && pickHeight(column + 7, row * 3) > 0.9965) return STAR;
    return SKY + pickShade(row / 95, 4, column, row);
}

/** Pines on both sides, the taller ones nearer the edges, with their inner sides lit. */
function pickTree(column: number, row: number, out: number): number | undefined {
    for (let i = 0; i < PINES.length; i++) {
        const { at, top, half } = PINES[i];
        const down = row - top;
        if (down < 0) continue;
        // The branches hang in tiers, each wider than the one above it
        const tier = 9 + i % 3;
        const reach = Math.min(half, (down / (108 - top)) * half * 0.75 + ((down % tier) / tier) * 5 + 1.5 * pickHeight(column, Math.floor(row / 2)));
        const across = column - at;
        if (Math.abs(across) > reach) continue;
        const toFire = (at < FIRE_COLUMNS / 2 ? across : -across) / Math.max(1, reach);
        const light = (0.5 + 0.5 * toFire) * Math.max(0, 1.15 - out / 95) * (0.35 + 0.65 * (row / 108)) * (0.55 + 0.9 * findNoise(column / 2, row / 2));
        return TREES + pickShade(light, 4, column, row);
    }
    // More of the wood, a long way behind
    return row > 78 - 13 * findNoise(column / 6, 9) - 9 * pickHeight(Math.floor(column / 2), 5) ? TREES : undefined;
}

const PINES = [
    { at: 14, top: 8, half: 20 }, { at: 147, top: 2, half: 21 }, { at: 40, top: 32, half: 15 }, { at: 124, top: 28, half: 15 }, { at: -2, top: 22, half: 16 }, { at: 163, top: 26, half: 14 },
] as const;

/** Two logs that cross in the fire. */
function pickLog(column: number, row: number): number | undefined {
    for (let i = 0; i < 2; i++) {
        const lean = i === 0 ? 0.17 : -0.2;
        const across = column - FIRE_COLUMNS / 2 - (i === 0 ? 3 : -4);
        const down = row - 112 - lean * across;
        if (Math.abs(across) > 27 || Math.abs(down) > 3.4) continue;
        // The cut end shows its rings
        if (Math.abs(across) > 24.5) return LOGS + (Math.abs(down) < 1.5 ? 2 : 3);
        return LOGS + pickShade(0.85 - (down + 3.4) / 7.5 + 0.5 * (findNoise(column / 4, row * 1.3 + 20 * i) - 0.5), 4, column, row);
    }
    return undefined;
}

/** A ring of stones round the fire, of which the near side shows. */
function pickStone(column: number, row: number): number | undefined {
    for (let i = 0; i < STONE_COUNT; i++) {
        const x = FIRE_COLUMNS / 2 + RING.half * ((2 * i) / (STONE_COUNT - 1) - 1);
        const y = findRingRow(x);
        const wide = 5.2 + 1.2 * pickHeight(i, 2);
        const tall = 4 + 1.4 * pickHeight(i, 3);
        const across = (column + 0.5 - x) / wide;
        const down = (row + 0.5 - y) / tall;
        if (across * across + down * down > 1) continue;
        // The side nearest the fire is lit
        const light = 0.5 - 0.42 * down - 0.4 * across * Math.sign(x - FIRE_COLUMNS / 2) + 0.4 * (findNoise(column / 2, row / 2) - 0.5);
        return STONES + pickShade(light, 4, column, row);
    }
    return undefined;
}

const STONE_COUNT = 10;
/** The ring's middle row, and how far it reaches across and down. */
const RING = { row: 112, half: 50, deep: 9 } as const;

/** Returns the row that the near side of the ring is on, for a column. */
function findRingRow(column: number): number {
    return RING.row + RING.deep * Math.sqrt(Math.max(0, 1 - ((column - FIRE_COLUMNS / 2) / RING.half) ** 2));
}

/** Whether a square is on the ground on the visitor's side of the stones, which hides the foot of the fire. */
function isGroundInFront(column: number, row: number): boolean {
    return row > findRingRow(column);
}
