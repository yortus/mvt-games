import type { HedgerowPuzzle } from './hedgerow-puzzle';

// A puzzle's marks, kept as plain values for storage, and read back. What is
// read back comes from the visitor's browser, so it is checked first.
// Anything that is not a whole save of the same puzzle is ignored.

/** A puzzle as it stood, kept as plain values for storage. */
export interface PuzzleSave {
    /** The puzzle it is of, as `describePuzzle` writes it. */
    readonly puzzle: string;
    /** Each side's mark, as a digit: 0 for none, 1 for hedge, 2 for a cross. */
    readonly marks: string;
}

/** A puzzle's size and clues, read back from its description. */
export interface PuzzleDescription {
    readonly rows: number;
    readonly cols: number;
    readonly clues: Int8Array;
}

/**
 * Returns `puzzle` written out as its size and its clues, a character for
 * each square, row by row, with `.` for a square without one, such as
 * `3x3 2.1..3.0.`. Two puzzles with the same description are the same
 * puzzle, so the description is all it takes to make the puzzle again.
 */
export function describePuzzle(puzzle: HedgerowPuzzle): string {
    let clues = '';
    for (let cell = 0; cell < puzzle.clues.length; cell++) clues += puzzle.clues[cell] < 0 ? '.' : String(puzzle.clues[cell]);
    return `${puzzle.grid.rows}x${puzzle.grid.cols} ${clues}`;
}

/** Returns the size and clues that `description` writes out, or undefined if it isn't a description that `describePuzzle` could write. */
export function readPuzzleDescription(description: unknown): PuzzleDescription | undefined {
    if (typeof description !== 'string') return undefined;
    const match = DESCRIPTION.exec(description);
    if (match === null) return undefined;
    const rows = Number(match[1]);
    const cols = Number(match[2]);
    if (rows < 2 || cols < 2 || rows > MOST_SIZE || cols > MOST_SIZE || match[3].length !== rows * cols) return undefined;
    return { rows, cols, clues: Int8Array.from(match[3], (char) => (char === '.' ? -1 : Number(char))) };
}

/** Returns the save of `puzzle` with `marks`. */
export function writePuzzleSave(puzzle: HedgerowPuzzle, marks: Readonly<Uint8Array>): PuzzleSave {
    return { puzzle: describePuzzle(puzzle), marks: marks.join('') };
}

/** Returns the description in `saved`, if it is a save at all, or undefined if not. */
export function readSavedDescription(saved: unknown): string | undefined {
    if (typeof saved !== 'object' || saved === null) return undefined;
    const { puzzle } = saved as Record<string, unknown>;
    return typeof puzzle === 'string' ? puzzle : undefined;
}

/** Returns the marks in `saved`, if it is a whole save of `puzzle`, or undefined if not. */
export function readPuzzleSave(saved: unknown, puzzle: HedgerowPuzzle): Uint8Array | undefined {
    if (typeof saved !== 'object' || saved === null) return undefined;
    const { puzzle: description, marks } = saved as Record<string, unknown>;
    if (description !== describePuzzle(puzzle) || typeof marks !== 'string') return undefined;
    if (marks.length !== puzzle.grid.sideCount || !/^[012]*$/.test(marks)) return undefined;
    return Uint8Array.from(marks, Number);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A description: rows, columns, and a clue or a `.` for each square. */
const DESCRIPTION = /^(\d+)x(\d+) ([0-3.]+)$/;

/** The largest grid a description may give, so a save tampered with can't ask for a huge one. */
const MOST_SIZE = 60;
