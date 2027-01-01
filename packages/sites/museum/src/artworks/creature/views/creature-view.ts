import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createPixelPicture, findNoise, pickHeight } from '../../shared';
import { COLOUR_COUNT, type CreatureModel, DRAWING_SIZE } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CreatureViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch draws on the grid or chooses a colour. */
    readonly model: CreatureModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the grid with its colours under it, the creature walking beside it, and a herd of its kind walking below. */
export function CreatureView({ model, width, height }: CreatureViewBindings): Container {
    const backdrop = new Uint8Array(COLUMNS * ROWS);
    const squares = new Uint8Array(COLUMNS * ROWS);
    drawBackdrop(backdrop);
    const picture = createPixelPicture({ name: 'creature', width, height, columns: COLUMNS, rows: ROWS, colourCount: SCENE + SCENE_COLOURS.length });
    HERD.forEach((body, herd) => {
        COLOURS.forEach((colour, i) => picture.setColour(herd * COLOUR_COUNT + i, i >= 1 && i <= 3 ? body[i - 1] : colour));
    });
    SCENE_COLOURS.forEach((colour, i) => picture.setColour(SCENE + i, colour));
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x, y) => touch(x, y, true), onMoved: (x, y) => touch(x, y, false) });
    let drawnVersion = -1;
    let drawnColour = -1;
    let drawnDistance = -1;
    setRefresh(view, () => {
        const distance = Math.floor(model.distance);
        if (model.version !== drawnVersion || model.colour !== drawnColour || distance !== drawnDistance) {
            [drawnVersion, drawnColour, drawnDistance] = [model.version, model.colour, distance];
            drawAll(distance);
            picture.setSquares(squares);
        }
        picture.apply();
    });
    return view;

    function touch(x: number, y: number, isNew: boolean): void {
        const column = (x / width) * COLUMNS;
        const row = (y / height) * ROWS;
        const swatch = Math.floor((column - GRID.x) / SWATCH.step);
        if (row >= SWATCH.y - 1 && row < SWATCH.y + SWATCH.size + 1) {
            if (isNew && swatch >= 0 && swatch < COLOUR_COUNT) model.colour = swatch;
        }
        else model.draw(Math.floor((column - GRID.x) / GRID.scale), Math.floor((row - GRID.y) / GRID.scale));
    }

    function drawAll(distance: number): void {
        squares.set(backdrop);
        // The ground under both walks moves past at the speed they walk
        drawGround(STAGE.floor, STAGE.x, STAGE.x + STAGE.width, distance, 1);
        drawGround(PARADE_FLOOR, 0, COLUMNS, distance, 0);
        for (let i = 0; i < DRAWING_SIZE * DRAWING_SIZE; i++) {
            const column = i % DRAWING_SIZE;
            const row = Math.floor(i / DRAWING_SIZE);
            const drawn = model.drawing[i];
            // An empty square shows the paper, in a faint check
            fill(GRID.x + column * GRID.scale, GRID.y + row * GRID.scale, GRID.scale - 1, GRID.scale - 1, drawn === 0 ? PAPER + ((column + row) & 1) : drawn);
            const walked = model.walking[i];
            if (walked === 0) continue;
            fill(STAGE.x + 5 + column * STAGE.scale, STAGE.floor - (DRAWING_SIZE - row) * STAGE.scale, STAGE.scale, STAGE.scale, walked);
            for (let herd = 0; herd < HERD.length; herd++) {
                // Each is a little out of line with the next
                fill(5 + herd * 26 + column, PARADE_FLOOR - DRAWING_SIZE + row + (herd % 2) * 2, 1, 1, herd * COLOUR_COUNT + walked);
            }
        }
        for (let i = 0; i < COLOUR_COUNT; i++) {
            const x = GRID.x + i * SWATCH.step;
            if (i === model.colour) fill(x - 1, SWATCH.y - 1, SWATCH.size + 2, SWATCH.size + 2, CHOSEN);
            if (i > 0) fill(x, SWATCH.y, SWATCH.size, SWATCH.size, i);
            else for (let j = 0; j < SWATCH.size ** 2; j++) fill(x + j % SWATCH.size, SWATCH.y + Math.floor(j / SWATCH.size), 1, 1, PAPER + (((j % SWATCH.size) >> 2) + (Math.floor(j / SWATCH.size) >> 2) & 1));
        }
    }

    /** Draws a strip of grass, with tufts and stones that pass by. */
    function drawGround(floor: number, from: number, to: number, distance: number, seed: number): void {
        for (let x = from; x < to; x++) {
            const along = x + distance;
            const tuft = pickHeight(along, seed);
            if (tuft > 0.8) fill(x, floor - 1, 1, 1, GRASS + 2);
            if (tuft > 0.95) fill(x, floor - 2, 1, 1, GRASS + 2);
            for (let y = 0; y < GROUND_ROWS; y++) {
                const height = pickHeight(along, y + 7 + seed);
                fill(x, floor + y, 1, 1, y === 0 ? GRASS + 2 : height > 0.86 ? GRASS + (y < 3 ? 2 : 3) : GRASS + (y < 2 ? 1 : 0));
            }
        }
    }

    function fill(x: number, y: number, wide: number, tall: number, number: number): void {
        for (let row = y; row < y + tall; row++) {
            for (let column = x; column < x + wide; column++) squares[row * COLUMNS + column] = number;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 160;
const ROWS = 128;
const GRID = { x: 6, y: 5, scale: 5 } as const;
const SWATCH = { y: 87, size: 8, step: 10 } as const;
const STAGE = { x: 92, y: 5, width: 62, floor: 78, scale: 3 } as const;
const PARADE_FLOOR = 122;
const GROUND_ROWS = 6;

/** The colours to draw with. The first stands for none, and the next three are the body's. */
const COLOURS = [0x000000, 0x4c5578, 0x8f9bc0, 0xc9d3ea, 0xfdf8ea, 0x1a1626, 0xe8925a, 0xc4543f] as const;
/** The body's three colours for each of the herd, the first of which are the drawing's own. */
const HERD = [
    [0x4c5578, 0x8f9bc0, 0xc9d3ea], [0x8a2f4f, 0xe0607e, 0xffb0b0], [0x1f6b4c, 0x4fb56b, 0xb8e986], [0x7a4a12, 0xe0a02c, 0xffe07a], [0x4a2f8a, 0x8a62d8, 0xd0b0ff], [0x14607a, 0x2fb0c4, 0xa6f0e4],
] as const;
/** The rest of the picture's colours come after all of theirs. */
const SCENE = HERD.length * COLOUR_COUNT;
const SCENE_COLOURS = [0x201c33, 0x2b2743, 0x45406a, 0x3c385e, 0xffd34a, 0x7ec4d8, 0xa6dbe2, 0xd9f1ec, 0x2f6e4a, 0x3d8a4e, 0x7cc35a, 0xc9b98a, 0x5b9db4] as const;
const [WALL, PAPER, CHOSEN, SKY, GRASS, HILL] = [SCENE, SCENE + 2, SCENE + 4, SCENE + 5, SCENE + 8, SCENE + 12];

/** The wall behind everything, and the sky and hills behind the two walks. */
function drawBackdrop(squares: Uint8Array): void {
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLUMNS; x++) {
            const isStage = x >= STAGE.x && x < STAGE.x + STAGE.width && y >= STAGE.y && y < STAGE.floor + GROUND_ROWS;
            const isParade = y >= 99;
            squares[y * COLUMNS + x] = isStage ? pickSky(x, y - STAGE.y, STAGE.floor - STAGE.y) : isParade ? pickSky(x + 60, y - 99, PARADE_FLOOR - 99) : WALL + (((x >> 1) + (y >> 1)) % 4 === 0 ? 1 : 0);
        }
    }
}

function pickSky(x: number, y: number, floor: number): number {
    if (y > floor * 0.86 - 0.32 * floor * findNoise(x / 15, 2)) return HILL;
    const cloud = findNoise(x / 13, y / 4 + 3) * 0.7 + findNoise(x / 4, y / 2) * 0.3;
    if (cloud > 0.66) return SKY + 2;
    return SKY + (y > floor * 0.55 ? 1 : 0);
}
