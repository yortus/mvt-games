import { findThreshold } from '../../shared';
import { choosePalette, findClosest } from './choose-palette';
import { paintSunset, SUNSET_COLUMNS, SUNSET_ROWS } from './paint-sunset';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How two colours are mixed to look like one between them: not at all, in a pattern, or by passing on what each square gets wrong. */
export const MIXINGS = ['None', 'Pattern', 'Scattered'] as const;
/** The most colours is two, doubled until there are 2 to the power of this. */
export const MOST_DOUBLINGS = 8;

/** One picture, painted with only so many colours. When they change, it's painted again, from the top down. */
export interface FewColoursModel {
    /** Red, green and blue for each square, from 0 to 1, a row at a time from the top. */
    readonly painted: Float32Array;
    /** The colours that it's being painted with, from the darkest to the lightest. */
    readonly palette: Float32Array;
    /** Goes up whenever a square changes. */
    readonly version: number;
    /** There are 2 to the power of this many colours. Until the visitor sets it, it goes up and down by itself. */
    doublings: number;
    /** Which of `MIXINGS` is used. */
    mixingIndex: number;
    /** Where the magnifying glass is, in squares, and whether it's there. */
    readonly glassX: number;
    readonly glassY: number;
    readonly isGlassHeld: boolean;
    readonly holdGlass: (column: number, row: number) => void;
    readonly putGlassAway: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFewColoursModel(): FewColoursModel {
    const picture = paintSunset();
    const painted = new Float32Array(picture.length);
    /** What the squares got wrong so far, passed on to the ones not painted yet: this row and the next. */
    const errors = new Float32Array((SUNSET_COLUMNS + 2) * 2 * 3);
    let doublings = START_DOUBLINGS;
    let mixingIndex: number = MIXINGS.indexOf('Scattered');
    let palette = choosePaletteForMixing();
    let version = 0;
    /** How many rows are painted, and how much of the next one is due. */
    let rowsPainted = 0;
    let rowsDue = 0;
    let isRising = true;
    let changeInMs = CHANGE_MS;
    let glassX = 0;
    let glassY = 0;
    let isGlassHeld = false;
    // The visitor finds it already painted
    paintRows(SUNSET_ROWS);

    return {
        painted,
        get palette() {
            return palette;
        },
        get version() {
            return version;
        },
        get doublings() {
            return doublings;
        },
        set doublings(value) {
            changeInMs = REST_MS;
            changeDoublings(Math.max(1, Math.min(MOST_DOUBLINGS, Math.round(value))));
        },
        get mixingIndex() {
            return mixingIndex;
        },
        set mixingIndex(value) {
            if (value === mixingIndex) return;
            mixingIndex = value;
            changeInMs = Math.max(changeInMs, REST_MS);
            paintAgain();
        },
        get glassX() {
            return glassX;
        },
        get glassY() {
            return glassY;
        },
        get isGlassHeld() {
            return isGlassHeld;
        },
        holdGlass(column, row) {
            isGlassHeld = true;
            glassX = Math.max(0, Math.min(SUNSET_COLUMNS, column));
            glassY = Math.max(0, Math.min(SUNSET_ROWS, row));
        },
        putGlassAway() {
            isGlassHeld = false;
        },

        update(deltaMs) {
            if (rowsPainted < SUNSET_ROWS) {
                rowsDue += (ROWS_PER_SECOND * deltaMs) / 1000;
                const whole = Math.floor(rowsDue);
                rowsDue -= whole;
                paintRows(whole);
            }
            // It waits while someone looks through the glass
            if (isGlassHeld) return;
            changeInMs -= deltaMs;
            if (changeInMs > 0) return;
            changeInMs += CHANGE_MS;
            if (doublings === MOST_DOUBLINGS) isRising = false;
            else if (doublings === 1) isRising = true;
            changeDoublings(doublings + (isRising ? 1 : -1));
        },
    };

    function changeDoublings(value: number): void {
        if (value === doublings) return;
        doublings = value;
        paintAgain();
    }

    function choosePaletteForMixing(): Float32Array {
        return choosePalette(picture, 2 ** doublings, MIXINGS[mixingIndex] !== 'None');
    }

    function paintAgain(): void {
        palette = choosePaletteForMixing();
        rowsPainted = 0;
        rowsDue = 0;
        errors.fill(0);
        version++;
    }

    function paintRows(count: number): void {
        const last = Math.min(SUNSET_ROWS, rowsPainted + count);
        if (last === rowsPainted) return;
        for (; rowsPainted < last; rowsPainted++) paintRow(rowsPainted);
        version++;
    }

    function paintRow(row: number): void {
        const mixing = MIXINGS[mixingIndex];
        const nextRow = (SUNSET_COLUMNS + 2) * 3;
        // The fewer the colours, the further apart they are, and the more there is to mix
        const reach = PATTERN_REACH / Math.cbrt(2 ** doublings);
        for (let column = 0; column < SUNSET_COLUMNS; column++) {
            const at = (row * SUNSET_COLUMNS + column) * 3;
            const error = (column + 1) * 3;
            const nudge = mixing === 'Pattern' ? (findThreshold(column, row) - 0.5) * reach : 0;
            const isScattered = mixing === 'Scattered';
            const red = picture[at] + nudge + (isScattered ? errors[error] : 0);
            const green = picture[at + 1] + nudge + (isScattered ? errors[error + 1] : 0);
            const blue = picture[at + 2] + nudge + (isScattered ? errors[error + 2] : 0);
            const closest = findClosest(palette, red, green, blue) * 3;
            for (let part = 0; part < 3; part++) painted[at + part] = palette[closest + part];
            if (!isScattered) continue;
            for (let part = 0; part < 3; part++) {
                // Seven sixteenths of what's wrong goes to the next square, and the rest to the three below
                const wrong = Math.max(-MOST_ERROR, Math.min(MOST_ERROR, (part === 0 ? red : part === 1 ? green : blue) - palette[closest + part])) / 16;
                errors[error + 3 + part] += wrong * 7;
                errors[nextRow + error - 3 + part] += wrong * 3;
                errors[nextRow + error + part] += wrong * 5;
                errors[nextRow + error + 3 + part] += wrong;
            }
        }
        errors.copyWithin(0, nextRow);
        errors.fill(0, nextRow);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const START_DOUBLINGS = 3;
const ROWS_PER_SECOND = 140;
/** How long it stays as it is before the number of colours changes by itself, and how long it waits after the visitor changes something. */
const CHANGE_MS = 6000;
const REST_MS = 40_000;
/** How far the pattern moves a colour, for a palette of one. */
const PATTERN_REACH = 0.8;
/** What a square gets wrong can build up where no colour comes close, so it's kept in bounds. */
const MOST_ERROR = 0.6;
