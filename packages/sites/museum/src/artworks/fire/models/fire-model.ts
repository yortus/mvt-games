import type { Random } from '@mvtjs/game-kit/random';
import { findNoise } from '../../shared';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The fire's size, in squares. */
export const FIRE_COLUMNS = 160;
export const FIRE_ROWS = 128;
/** The most heat that a square can hold. */
export const HOTTEST = 255;

/** A camp fire made of squares of heat. The heat rises a square at a time, and is lost on the way. */
export interface FireModel {
    /** How hot each square is, from 0 to `HOTTEST`, a row at a time from the top. */
    readonly heats: Uint8Array;
    /** Goes up each time the heat rises. */
    readonly version: number;
    /** How much light the fire gives, from 0 to about 1. It changes too slowly to flicker. */
    readonly light: number;
    /** How much wood is on it, from 0 to 1. */
    fuel: number;
    /** How hard the wind blows, from -1, to the left, to 1, to the right. */
    wind: number;
    /** Sets light to a place, in squares. It burns out after a few seconds. */
    readonly ignite: (column: number, row: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FireModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFireModel({ random }: FireModelOptions): FireModel {
    let heats = new Float32Array(FIRE_COLUMNS * FIRE_ROWS);
    let risen = new Float32Array(FIRE_COLUMNS * FIRE_ROWS);
    const shown = new Uint8Array(FIRE_COLUMNS * FIRE_ROWS);
    /** How brightly each square burns by itself, where the visitor has set light to it. */
    const alight = new Float32Array(FIRE_COLUMNS * FIRE_ROWS);
    const sparks = Array.from({ length: SPARK_COUNT }, () => ({ column: 0, row: -1, across: 0 }));
    const draughts = createDraughts();
    let fuel = 0.65;
    let wind = 0;
    let version = 0;
    let light = 0;
    let steps = 0;
    let dueMs = 0;
    // The visitor finds it burning
    for (let i = 0; i < FIRE_ROWS; i++) takeStep();
    light = measureHeat();

    return {
        heats: shown,
        get version() {
            return version;
        },
        get light() {
            return light;
        },
        get fuel() {
            return fuel;
        },
        set fuel(value) {
            fuel = value;
        },
        get wind() {
            return wind;
        },
        set wind(value) {
            wind = value;
        },
        ignite(column, row) {
            const [middle, level] = [Math.floor(column), Math.floor(row)];
            for (let y = Math.max(0, level - TOUCH_REACH); y <= Math.min(FIRE_ROWS - 1, level + TOUCH_REACH); y++) {
                for (let x = Math.max(0, middle - TOUCH_REACH); x <= Math.min(FIRE_COLUMNS - 1, middle + TOUCH_REACH); x++) {
                    if (Math.hypot(x - middle, y - level) <= TOUCH_REACH) alight[y * FIRE_COLUMNS + x] = 1;
                }
            }
        },

        update(deltaMs) {
            for (dueMs += deltaMs; dueMs >= STEP_MS; dueMs -= STEP_MS) {
                takeStep();
                light += (measureHeat() - light) * LIGHT_SHARE;
            }
        },
    };

    function takeStep(): void {
        steps++;
        version++;
        feedFire();
        // Each square averages the ones below it, and loses more where the air is cooler. The cool air rises too.
        const lean = wind * 1.5;
        for (let row = 0; row < FIRE_ROWS - 1; row++) {
            for (let column = 0; column < FIRE_COLUMNS; column++) {
                const place = row * FIRE_COLUMNS + column;
                const from = Math.max(1, Math.min(FIRE_COLUMNS - 2, column - Math.floor(lean + random.next()))) + (row + 1) * FIRE_COLUMNS;
                const above = Math.min(FIRE_ROWS - 1, row + 2) * FIRE_COLUMNS - (row + 1) * FIRE_COLUMNS;
                const heat = (heats[from - 1] + 2 * heats[from] + heats[from + 1] + 2 * heats[from + above]) / 6;
                const cooler = draughts[((row + steps) % DRAUGHT_ROWS) * FIRE_COLUMNS + column];
                risen[place] = Math.max(0, heat - cooler);
                if (alight[place] === 0) continue;
                risen[place] = Math.max(risen[place], alight[place] * HOTTEST * (0.45 + 0.75 * findNoise(column / 2.5, steps / 4 + row / 3)));
                alight[place] = alight[place] < 0.12 ? 0 : alight[place] * KEEP_ALIGHT;
            }
        }
        [heats, risen] = [risen, heats];
        for (let i = 0; i < shown.length; i++) shown[i] = heats[i];
        moveSparks();
    }

    /** Makes the bottom row, and the wood above it, hot. More wood makes a wider fire. */
    function feedFire(): void {
        const half = 8 + 34 * fuel;
        for (let row = FIRE_BED; row < FIRE_ROWS; row++) {
            for (let column = 1; column < FIRE_COLUMNS - 1; column++) {
                const out = Math.abs(column + 0.5 - FIRE_COLUMNS / 2) / half;
                const patch = findNoise(column / 7, steps / 9) * 0.7 + random.next() * 0.55;
                const heat = fuel < 0.02 ? 0 : HOTTEST * Math.max(0, Math.min(1, (1.25 - out * out) * (0.35 + patch) * (0.45 + 0.65 * fuel)));
                heats[row * FIRE_COLUMNS + column] = heat;
            }
        }
    }

    /** Sparks fly up from the fire, and go out as they rise. */
    function moveSparks(): void {
        for (let i = 0; i < sparks.length; i++) {
            const spark = sparks[i];
            if (spark.row < 0) {
                if (random.next() > SPARK_CHANCE * fuel) continue;
                spark.column = FIRE_COLUMNS / 2 + random.between(-30, 30) * fuel;
                spark.row = FIRE_BED - random.between(8, 40);
                spark.across = random.between(-0.3, 0.3);
            }
            spark.row -= 1.5;
            spark.across += random.between(-0.12, 0.12);
            spark.column += spark.across + wind * 1.4;
            const column = Math.floor(spark.column);
            if (column < 0 || column >= FIRE_COLUMNS || spark.row < 0) {
                spark.row = -1;
                continue;
            }
            const place = Math.floor(spark.row) * FIRE_COLUMNS + column;
            shown[place] = Math.max(shown[place], Math.min(1, 0.25 + spark.row / FIRE_ROWS) * HOTTEST);
        }
    }

    /** Returns how much of the picture is hot, where 1 is a fire as large as it gets. */
    function measureHeat(): number {
        let sum = 0;
        for (let i = 0; i < heats.length; i += 3) sum += heats[i];
        return Math.min(1.2, (sum * 3) / heats.length / HOTTEST / FULL_FIRE);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const STEP_MS = 1000 / 30;
/** The first of the rows that the wood keeps hot. */
const FIRE_BED = FIRE_ROWS - 14;
const TOUCH_REACH = 5;
/** How much of a flame that the visitor lit is left after a step. It lasts about four seconds. */
const KEEP_ALIGHT = 0.982;
const SPARK_COUNT = 14;
const SPARK_CHANCE = 0.05;
/** How much of the picture's heat it takes to be a large fire, and how quickly its light follows it. */
const FULL_FIRE = 0.27;
const LIGHT_SHARE = 0.06;
const DRAUGHT_ROWS = 128;

/** Returns how much heat each square loses as the air passes. It has patches of several sizes, which give the flames their tongues, and its last row meets its first. */
function createDraughts(): Float32Array {
    const draughts = new Float32Array(DRAUGHT_ROWS * FIRE_COLUMNS);
    for (let row = 0; row < DRAUGHT_ROWS; row++) {
        // The last few rows blend into the ones that come before the first
        const blend = Math.max(0, (row - DRAUGHT_ROWS + 32) / 32);
        for (let column = 0; column < FIRE_COLUMNS; column++) {
            const cool = coolAt(column, row) * (1 - blend) + coolAt(column, row - DRAUGHT_ROWS) * blend;
            draughts[row * FIRE_COLUMNS + column] = 0.6 + 13 * Math.max(0, cool - 0.28);
        }
    }
    return draughts;
}

function coolAt(column: number, row: number): number {
    return 0.5 * findNoise(column / 11, row / 19 + 40) + 0.32 * findNoise(column / 5 + 9, row / 8 + 40) + 0.18 * findNoise(column / 2, row / 3 + 40);
}
