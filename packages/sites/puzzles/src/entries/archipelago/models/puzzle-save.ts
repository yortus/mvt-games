import type { ArchipelagoPuzzle } from './archipelago-puzzle';

// A puzzle's bridges, kept as plain values for storage, and read back. What
// is read back comes from the visitor's browser, so it is checked first.
// Anything that is not a whole save of the same puzzle is ignored.

/** A puzzle as it stood, kept as plain values for storage. */
export interface PuzzleSave {
    /** The puzzle it is of, as `describePuzzle` writes it. */
    readonly puzzle: string;
    /** Each link's bridges, as a digit, 0, 1 or 2. */
    readonly bridges: string;
}

/** A puzzle's size and islands, read back from its description. */
export interface PuzzleDescription {
    readonly rows: number;
    readonly cols: number;
    /** Each place's number, row by row, or -1 for open sea. */
    readonly places: Int8Array;
}

/**
 * Returns `puzzle` written out as its size and a character for each place,
 * row by row: an island's number, or `.` for open sea, such as
 * `3x3 2.3......1`. Two puzzles with the same description are the same
 * puzzle, so the description is all it takes to make the puzzle again.
 */
export function describePuzzle(puzzle: ArchipelagoPuzzle): string {
    const { rows, cols, islandAt, clues } = puzzle.chart;
    let places = '';
    for (let place = 0; place < rows * cols; place++) places += islandAt[place] < 0 ? '.' : String(clues[islandAt[place]]);
    return `${rows}x${cols} ${places}`;
}

/** Returns the size and islands that `description` writes out, or undefined if it isn't a description that `describePuzzle` could write. */
export function readPuzzleDescription(description: unknown): PuzzleDescription | undefined {
    if (typeof description !== 'string') return undefined;
    const match = DESCRIPTION.exec(description);
    if (match === null) return undefined;
    const rows = Number(match[1]);
    const cols = Number(match[2]);
    if (rows < 2 || cols < 2 || rows > MOST_SIZE || cols > MOST_SIZE || match[3].length !== rows * cols) return undefined;
    return { rows, cols, places: Int8Array.from(match[3], (char) => (char === '.' ? -1 : Number(char))) };
}

/** Returns the save of `puzzle` with `bridges`. */
export function writePuzzleSave(puzzle: ArchipelagoPuzzle, bridges: Readonly<Int8Array>): PuzzleSave {
    return { puzzle: describePuzzle(puzzle), bridges: bridges.join('') };
}

/** Returns the description in `saved`, if it is a save at all, or undefined if not. */
export function readSavedDescription(saved: unknown): string | undefined {
    if (typeof saved !== 'object' || saved === null) return undefined;
    const { puzzle } = saved as Record<string, unknown>;
    return typeof puzzle === 'string' ? puzzle : undefined;
}

/** Returns the bridges in `saved`, if it is a whole save of `puzzle`, or undefined if not. */
export function readPuzzleSave(saved: unknown, puzzle: ArchipelagoPuzzle): Int8Array | undefined {
    if (typeof saved !== 'object' || saved === null) return undefined;
    const { puzzle: description, bridges } = saved as Record<string, unknown>;
    if (description !== describePuzzle(puzzle) || typeof bridges !== 'string') return undefined;
    if (bridges.length !== puzzle.chart.linkCount || !/^[012]*$/.test(bridges)) return undefined;
    return Int8Array.from(bridges, Number);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A description: rows, columns, and a number or a `.` for each place. */
const DESCRIPTION = /^(\d+)x(\d+) ([1-8.]+)$/;

/** The largest sea a description may give, so a save tampered with can't ask for a huge one. */
const MOST_SIZE = 60;
