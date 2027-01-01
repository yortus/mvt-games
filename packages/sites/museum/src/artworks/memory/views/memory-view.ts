import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createPixelPicture } from '../../shared';
import { type MemoryModel, SET_COUNT, SET_SIZE, TILE_COUNT, TILE_SIZE, TILES, TOWN_COLUMNS, TOWN_ROWS } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MemoryViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch disturbs what's under it. */
    readonly model: MemoryModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the town, with the tiles it's made of below it, and below those, its colours. */
export function MemoryView({ model, width, height }: MemoryViewBindings): Container {
    const squares = new Uint8Array(COLUMNS * ROWS).fill(WALL);
    /** The set that each tile was last seen in, to draw it in below. */
    const sets = Uint8Array.from(TILES, ({ set }) => set);
    const picture = createPixelPicture({ name: 'memory', width, height, columns: COLUMNS, rows: ROWS, colourCount: WALL + 1 });
    picture.setColour(WALL, 0x17142a);
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: disturb, onMoved: disturb, onReleased: model.stopDisturbing });
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            const { places, colours } = model;
            for (let place = 0; place < places.length; place++) {
                const tile = places[place] % TILE_COUNT;
                const set = Math.floor(places[place] / TILE_COUNT);
                sets[tile] = set;
                drawTile(tile, set, (place % TOWN_COLUMNS) * TILE_SIZE, Math.floor(place / TOWN_COLUMNS) * TILE_SIZE);
            }
            for (let tile = 0; tile < TILE_COUNT; tile++) {
                drawTile(tile, sets[tile], SHELF.x + (tile % SHELF.across) * SHELF.step, SHELF.y + Math.floor(tile / SHELF.across) * SHELF.step);
            }
            for (let i = 0; i < colours.length; i++) {
                picture.setColour(i, colours[i]);
                for (let j = 0; j < STRIP.wide * STRIP.tall; j++) {
                    squares[(STRIP.y + Math.floor(j / STRIP.wide)) * COLUMNS + STRIP.x + i * STRIP.wide + Math.floor(i / SET_SIZE) * STRIP.gap + (j % STRIP.wide)] = i;
                }
            }
            picture.setSquares(squares);
        }
        picture.apply();
    });
    return view;

    function drawTile(tile: number, set: number, x: number, y: number): void {
        for (let i = 0; i < TILE_SIZE * TILE_SIZE; i++) {
            squares[(y + Math.floor(i / TILE_SIZE)) * COLUMNS + x + (i % TILE_SIZE)] = set * SET_SIZE + model.shapes[tile * TILE_SIZE * TILE_SIZE + i];
        }
    }

    function disturb(x: number, y: number): void {
        const column = Math.floor((x / width) * COLUMNS);
        const row = Math.floor((y / height) * ROWS);
        if (column < 0 || column >= COLUMNS || row < 0) return;
        if (row < TOWN_ROWS * TILE_SIZE) {
            model.disturbTown(column, row);
            return;
        }
        const across = Math.floor((column - SHELF.x) / SHELF.step);
        const down = Math.floor((row - SHELF.y) / SHELF.step);
        const tileColumn = column - SHELF.x - across * SHELF.step;
        const tileRow = row - SHELF.y - down * SHELF.step;
        if (across >= 0 && across < SHELF.across && down >= 0 && down < TILE_COUNT / SHELF.across && tileColumn < TILE_SIZE && tileRow < TILE_SIZE) {
            model.disturbTile(down * SHELF.across + across, tileColumn, tileRow);
            return;
        }
        const set = Math.floor((column - STRIP.x) / STRIP_STEP);
        const inSet = Math.floor((column - STRIP.x - set * STRIP_STEP) / STRIP.wide);
        if (row >= STRIP.y && row < STRIP.y + STRIP.tall && set >= 0 && set < SET_COUNT && inSet < SET_SIZE) model.disturbColour(set * SET_SIZE + inSet);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = TOWN_COLUMNS * TILE_SIZE;
const ROWS = 128;
/** The wall behind the tiles comes after all of the town's colours. */
const WALL = SET_COUNT * SET_SIZE;
/** Where the tiles are, in two rows, and the strip of colours. */
const SHELF = { x: 8, y: 100, across: 16, step: 9 } as const;
const STRIP = { x: 6, y: 121, wide: 4, tall: 4, gap: 3 } as const;
const STRIP_STEP = STRIP.wide * SET_SIZE + STRIP.gap;
