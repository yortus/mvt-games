import type { Random } from '@mvtjs/game-kit/random';
import { RECOLOURED, SET_SIZE, TILE_COUNT, TILE_SIZE, TILES, TOWN, TOWN_COLOURS, TOWN_COLUMNS, WATER_MARK } from './town';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The parts of the memory that a touch can disturb: the tiles' shapes, which tile is in each place, or the colours. */
export const MEMORY_PARTS = ['Shapes', 'Places', 'Colours'] as const;

/** The memory of an old computer that's showing a town. It can be disturbed, and mends itself when it's left alone. */
export interface MemoryModel {
    /** The squares of every tile, a tile at a time and a row at a time from the top. Each is a number in a set of colours. */
    readonly shapes: Uint8Array;
    /** What's in each place in the town, a row at a time from the top: the number of a tile, plus 32 times the number of a set of colours. */
    readonly places: Uint8Array;
    /** The sets of colours, one after another, from 0x000000 to 0xffffff. */
    readonly colours: Uint32Array;
    /** Goes up when any of it changes. */
    readonly version: number;
    /** Which of `MEMORY_PARTS` a touch disturbs. */
    partIndex: number;
    /** Disturbs the memory behind one square of the town, at a column and a row of its squares. */
    readonly disturbTown: (column: number, row: number) => void;
    /** Disturbs one square of a tile, wherever it's used. */
    readonly disturbTile: (tile: number, column: number, row: number) => void;
    readonly disturbColour: (index: number) => void;
    /** Ends a touch, so that the next one can disturb the same place again. */
    readonly stopDisturbing: () => void;
    /** Mixes up all of it at once. */
    readonly scramble: () => void;
    /** Puts all of it right at once. */
    readonly restore: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MemoryModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMemoryModel({ random }: MemoryModelOptions): MemoryModel {
    const goodShapes = readShapes();
    const goodPlaces = readPlaces();
    const shapes = goodShapes.slice();
    const places = goodPlaces.slice();
    const colours = Uint32Array.from(TOWN_COLOURS);
    const water = TILES.findIndex(({ mark }) => mark === WATER_MARK);
    let partIndex = 0;
    let version = 0;
    /** The last thing that this touch disturbed, so that holding still changes it only once. */
    let lastDisturbed = -1;
    let restMs = FIRST_FAULT_MS;
    let isWhole = true;
    /** How much of the memory has been checked since the mending began. */
    let checked = 0;
    let checkDue = 0;
    let waterMs = 0;

    return {
        shapes,
        places,
        colours,
        get version() {
            return version;
        },
        get partIndex() {
            return partIndex;
        },
        set partIndex(value) {
            partIndex = value;
        },
        disturbTown(column, row) {
            const place = Math.floor(row / TILE_SIZE) * TOWN_COLUMNS + Math.floor(column / TILE_SIZE);
            const tile = places[place] % TILE_COUNT;
            const [x, y] = [Math.floor(column) % TILE_SIZE, Math.floor(row) % TILE_SIZE];
            const part = MEMORY_PARTS[partIndex];
            if (part === 'Shapes') disturbSquare(tile, x, y);
            else if (part === 'Places') disturbPlace(place);
            else changeColour(Math.floor(places[place] / TILE_COUNT) * SET_SIZE + shapes[findSquare(tile, x, y)]);
        },
        disturbTile: disturbSquare,
        disturbColour: changeColour,
        stopDisturbing() {
            lastDisturbed = -1;
        },
        scramble() {
            // Whole tiles and whole sets change places, so what's left still has some order in it
            for (let tile = TILE_COUNT - 1; tile > 0; tile--) swap(shapes, tile, random.nextIndex(tile + 1), TILE_SIZE * TILE_SIZE);
            for (let index = colours.length - 1; index > 0; index--) swap(colours, index, random.nextIndex(index + 1), 1);
            for (let i = 0; i < places.length / 4; i++) places[random.nextIndex(places.length)] = random.nextIndex(256);
            noteDamage();
        },
        restore() {
            shapes.set(goodShapes);
            places.set(goodPlaces);
            colours.set(TOWN_COLOURS);
            version++;
            noteWhole();
        },

        update(deltaMs) {
            for (waterMs += deltaMs; waterMs >= WATER_STEP_MS; waterMs -= WATER_STEP_MS) moveWater();
            if (restMs > 0) {
                restMs -= deltaMs;
                if (restMs > 0) return;
                // When it has been whole for long enough, something goes wrong with it by itself
                if (isWhole) damageTile();
                return;
            }
            checkDue += (deltaMs * CHECKS_PER_SECOND) / 1000;
            for (; checkDue >= 1; checkDue--) mendNext();
        },
    };

    function disturbSquare(tile: number, column: number, row: number): void {
        const square = findSquare(tile, column, row);
        if (square === lastDisturbed) return;
        lastDisturbed = square;
        shapes[square] = (shapes[square] + 1 + random.nextIndex(SET_SIZE - 1)) % SET_SIZE;
        // Two others close by change too, so that a touch is easy to see
        for (let i = 0; i < 2; i++) {
            const x = (column + random.nextIndex(3) + TILE_SIZE - 1) % TILE_SIZE;
            const y = (row + random.nextIndex(3) + TILE_SIZE - 1) % TILE_SIZE;
            shapes[findSquare(tile, x, y)] = random.nextIndex(SET_SIZE);
        }
        noteDamage();
    }

    function disturbPlace(place: number): void {
        if (place === lastDisturbed) return;
        lastDisturbed = place;
        places[place] = (places[place] + 1 + random.nextIndex(255)) % 256;
        noteDamage();
    }

    function changeColour(index: number): void {
        if (index === lastDisturbed) return;
        lastDisturbed = index;
        colours[index] = random.nextIndex(0x1000000);
        noteDamage();
    }

    /** Spoils a tile that the town uses a lot, for a visitor who only watches. */
    function damageTile(): void {
        const tile = places[random.nextIndex(places.length)] % TILE_COUNT;
        for (let i = 0; i < 14; i++) shapes[tile * TILE_SIZE * TILE_SIZE + random.nextIndex(TILE_SIZE * TILE_SIZE)] = random.nextIndex(SET_SIZE);
        noteDamage();
    }

    function noteDamage(): void {
        version++;
        isWhole = false;
        restMs = MEND_AFTER_MS;
        checked = 0;
        checkDue = 0;
    }

    /** Checks one piece of the memory against what it should be: the colours first, then the places, then the rows of the shapes. */
    function mendNext(): void {
        if (isWhole) return;
        const place = checked - colours.length;
        const shapeRow = place - places.length;
        if (place < 0) mend(colours, TOWN_COLOURS, checked);
        else if (shapeRow < 0) mend(places, goodPlaces, place);
        // The water's rows turn round between checks, so a row is mended whole
        else for (let i = 0; i < TILE_SIZE; i++) mend(shapes, goodShapes, shapeRow * TILE_SIZE + i);
        checked++;
        if (checked < colours.length + places.length + TILE_COUNT * TILE_SIZE) return;
        noteWhole();
    }

    function noteWhole(): void {
        isWhole = true;
        restMs = FAULT_AFTER_MS;
    }

    function mend(memory: Uint8Array | Uint32Array, good: ArrayLike<number>, index: number): void {
        if (memory[index] === good[index]) return;
        memory[index] = good[index];
        version++;
    }

    /** Moves the water by turning its tile's rows round by a square. All the water moves with it. */
    function moveWater(): void {
        turnRows(shapes, water);
        turnRows(goodShapes, water);
        version++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long it's left alone before it's mended, and how long it stays whole before something goes wrong with it by itself. */
const MEND_AFTER_MS = 9000;
const FAULT_AFTER_MS = 14_000;
const FIRST_FAULT_MS = 6000;
const CHECKS_PER_SECOND = 95;
const WATER_STEP_MS = 260;

function findSquare(tile: number, column: number, row: number): number {
    return (tile * TILE_SIZE + row) * TILE_SIZE + column;
}

function readShapes(): Uint8Array {
    return Uint8Array.from(TILES.flatMap(({ rows }) => rows.flatMap((row) => [...row].map(Number))));
}

function readPlaces(): Uint8Array {
    return Uint8Array.from(TOWN.flatMap((row) => [...row].map((mark) => {
        const { mark: tileMark, set } = RECOLOURED[mark] ?? { mark, set: undefined };
        const tile = TILES.findIndex((each) => each.mark === tileMark);
        return tile + TILE_COUNT * (set ?? TILES[tile].set);
    })));
}

function turnRows(shapes: Uint8Array, tile: number): void {
    const start = findSquare(tile, 0, 0);
    for (let row = 0; row < TILE_SIZE; row++) {
        const from = start + row * TILE_SIZE;
        const last = shapes[from + TILE_SIZE - 1];
        shapes.copyWithin(from + 1, from, from + TILE_SIZE - 1);
        shapes[from] = last;
    }
}

/** Swaps two pieces of a memory, each `size` long. */
function swap(memory: Uint8Array | Uint32Array, a: number, b: number, size: number): void {
    for (let i = 0; i < size; i++) [memory[a * size + i], memory[b * size + i]] = [memory[b * size + i], memory[a * size + i]];
}
