import { MOST_UNDOS } from './model-constants';
import type { PaddockPuzzle } from './paddock-puzzle';
import { type PuzzleSave, readPuzzleSave, writePuzzleSave } from './puzzle-save';
import { CROSS, FENCE, UNKNOWN } from './side-states';
import { createUndoHistory } from './undo-history';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the player has marked a side as: nothing yet, fence, or crossed out, as a note that the fence doesn't run there. */
export type SideMark = 'unknown' | 'fence' | 'cross';

/** How a square's clue stands: still open, met by the fence round it, or broken by it. A square without a clue is always open. */
export type ClueState = 'open' | 'met' | 'broken';

/**
 * One paddock being fenced: the marks the player has made on its sides.
 * The player marks sides as fence or crosses, a stroke at a time, and the
 * puzzle is solved once the fence is its solution's. Every stroke can be
 * undone, back to the start of the visit. Once the puzzle is solved, it
 * takes no more marks.
 *
 * It points out what breaks a rule, as the marks are made. A post breaks
 * one with three or four sides fenced, or with one fenced and every other
 * crossed out, a dead end. A clue is met when the fence round its square
 * makes it exactly, a 0 once its sides are crossed out, and broken when it
 * has too much fence round it, or too many crosses to make it. And a fence that closes a loop, while the
 * puzzle isn't solved, is the wrong loop.
 */
export interface PuzzleModel {
    /** The paddock being fenced. */
    readonly puzzle: PaddockPuzzle;
    readonly markAt: (side: number) => SideMark;
    /** Whether `post`'s sides break a rule. */
    readonly isClashAt: (post: number) => boolean;
    /** Whether `side` is fenced, and part of a loop that closed while the puzzle isn't solved. */
    readonly isWrongLoopAt: (side: number) => boolean;
    /** How `cell`'s clue stands. */
    readonly clueStateAt: (cell: number) => ClueState;
    /** Whether the fence marked is the solution's. */
    readonly isSolved: boolean;
    /** How many strokes undo can take back. */
    readonly undoCount: number;
    /** A count that rises with every mark and every undo, so that progress can be kept, and the paddock redrawn, as it changes. */
    readonly changes: number;
    /** Fences and crosses marked, marks taken off, marks that broke a rule, and strokes undone, since the puzzle opened. */
    readonly fencesMarked: number;
    readonly crossesMarked: number;
    readonly marksCleared: number;
    readonly clashesMade: number;
    readonly undosDone: number;
    /** Fences marked in the stroke being made, or the last one. */
    readonly strokeFences: number;
    /** The side marked last, or -1. */
    readonly lastMarkedSide: number;

    /** Starts a stroke: the marks until it finishes are undone together. */
    startStroke: () => void;
    /** Marks `side`, as part of the stroke being made, or as a stroke of its own if none is. */
    mark: (side: number, mark: SideMark) => void;
    finishStroke: () => void;
    /** Takes back the last stroke. */
    undo: () => void;
    /** Returns the puzzle as it stands, to be restored later through the options' `saved`. */
    save: () => PuzzleSave;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PuzzleModelOptions {
    readonly puzzle: PaddockPuzzle;
    /**
     * A save of this puzzle, from `save`, maybe from a visit before. It is
     * read from storage, so it is checked first. One that is not a save of
     * this puzzle is ignored, and the puzzle starts afresh.
     */
    readonly saved?: unknown;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a puzzle with nothing marked, or as it was saved. */
export function createPuzzleModel(options: PuzzleModelOptions): PuzzleModel {
    const { puzzle } = options;
    const { grid, clues, solution } = puzzle;
    const { cellCount, postCount, sideCount, cellSides, postSides, sidePostA, sidePostB } = grid;
    const marks = readPuzzleSave(options.saved, puzzle) ?? new Uint8Array(sideCount);
    const history = createUndoHistory({ marks, mostUndos: MOST_UNDOS });

    // What the marks mean, worked out as they change, since views ask about them every frame
    const clashes = new Uint8Array(postCount);
    const wrongLoops = new Uint8Array(sideCount);
    const clueStates: ClueState[] = Array.from({ length: cellCount }, () => 'open');
    const piece = new Int32Array(postCount);
    const piecePosts = new Int32Array(postCount);
    const pieceFences = new Int32Array(postCount);
    let clashCount = 0;
    let isSolved = false;

    let isStroking = false;
    let changes = 0;
    let fencesMarked = 0;
    let crossesMarked = 0;
    let marksCleared = 0;
    let clashesMade = 0;
    let undosDone = 0;
    let strokeFences = 0;
    let lastMarkedSide = -1;
    findWhatMarksMean();

    const model: PuzzleModel = {
        puzzle,
        markAt: (side) => MARK_NAMES[marks[side]],
        isClashAt: (post) => clashes[post] === 1,
        isWrongLoopAt: (side) => wrongLoops[side] === 1,
        clueStateAt: (cell) => clueStates[cell],
        get isSolved() { return isSolved; },
        get undoCount() { return history.count; },
        get changes() { return changes; },
        get fencesMarked() { return fencesMarked; },
        get crossesMarked() { return crossesMarked; },
        get marksCleared() { return marksCleared; },
        get clashesMade() { return clashesMade; },
        get undosDone() { return undosDone; },
        get strokeFences() { return strokeFences; },
        get lastMarkedSide() { return lastMarkedSide; },
        startStroke() {
            if (isStroking || isSolved) return;
            isStroking = true;
            strokeFences = 0;
            history.start();
        },
        mark(side, mark) {
            const state = MARK_STATES[mark];
            if (isSolved || side < 0 || side >= sideCount || marks[side] === state) return;
            const isOwnStroke = !isStroking;
            if (isOwnStroke) model.startStroke();
            history.keepSide(side);
            marks[side] = state;
            lastMarkedSide = side;
            if (state === FENCE) {
                fencesMarked++;
                strokeFences++;
            }
            else if (state === CROSS) crossesMarked++;
            else marksCleared++;
            const clashesBefore = clashCount;
            findWhatMarksMean();
            if (clashCount > clashesBefore) clashesMade++;
            changes++;
            if (isOwnStroke) model.finishStroke();
        },
        finishStroke() {
            if (!isStroking) return;
            isStroking = false;
            history.finish();
        },
        undo() {
            if (isSolved) return;
            model.finishStroke();
            if (history.undo() === undefined) return;
            findWhatMarksMean();
            undosDone++;
            changes++;
        },
        save: () => writePuzzleSave(puzzle, marks),
    };
    return model;

    /** Works out the clashes, the clues' states, the wrong loops, and whether the puzzle is solved, from the marks. */
    function findWhatMarksMean(): void {
        isSolved = true;
        for (let side = 0; side < sideCount && isSolved; side++) {
            if ((marks[side] === FENCE) !== (solution[side] === FENCE)) isSolved = false;
        }
        clashCount = 0;
        findClashes();
        findClueStates();
        findWrongLoops();
    }

    function findClashes(): void {
        for (let post = 0; post < postCount; post++) {
            let fences = 0;
            let unknowns = 0;
            for (let i = 0; i < 4; i++) {
                const side = postSides[post * 4 + i];
                if (side < 0) continue;
                if (marks[side] === FENCE) fences++;
                else if (marks[side] === UNKNOWN) unknowns++;
            }
            const isClash = !isSolved && (fences > 2 || (fences === 1 && unknowns === 0));
            clashes[post] = isClash ? 1 : 0;
            if (isClash) clashCount++;
        }
    }

    function findClueStates(): void {
        for (let cell = 0; cell < cellCount; cell++) {
            const clue = clues[cell];
            if (clue < 0) {
                clueStates[cell] = 'open';
                continue;
            }
            let fences = 0;
            let unknowns = 0;
            for (let i = 0; i < 4; i++) {
                const mark = marks[cellSides[cell * 4 + i]];
                if (mark === FENCE) fences++;
                else if (mark === UNKNOWN) unknowns++;
            }
            if (fences > clue || fences + unknowns < clue) {
                clueStates[cell] = 'broken';
                clashCount++;
            }
            // A 0 is met from the start, so it counts as met only once its sides are crossed out, or it would fade too soon
            else clueStates[cell] = fences === clue && (clue > 0 || unknowns === 0) ? 'met' : 'open';
        }
    }

    /** Finds the pieces of fence, joined at their posts, that close a loop: as many fences as posts. Unless the puzzle is solved, each is a wrong loop. */
    function findWrongLoops(): void {
        wrongLoops.fill(0);
        if (isSolved) return;
        for (let post = 0; post < postCount; post++) piece[post] = post;
        for (let side = 0; side < sideCount; side++) {
            if (marks[side] !== FENCE) continue;
            const a = findPiece(sidePostA[side]);
            const b = findPiece(sidePostB[side]);
            if (a !== b) piece[a] = b;
        }
        piecePosts.fill(0);
        pieceFences.fill(0);
        for (let side = 0; side < sideCount; side++) {
            if (marks[side] !== FENCE) continue;
            pieceFences[findPiece(sidePostA[side])]++;
        }
        for (let post = 0; post < postCount; post++) piecePosts[findPiece(post)]++;
        for (let side = 0; side < sideCount; side++) {
            if (marks[side] !== FENCE) continue;
            const root = findPiece(sidePostA[side]);
            if (pieceFences[root] >= piecePosts[root]) wrongLoops[side] = 1;
        }
        // Each loop counts as one clash
        for (let post = 0; post < postCount; post++) {
            if (piece[post] === post && pieceFences[post] > 0 && pieceFences[post] >= piecePosts[post]) clashCount++;
        }
    }

    function findPiece(post: number): number {
        let root = post;
        while (piece[root] !== root) root = piece[root];
        while (piece[post] !== root) {
            const next = piece[post];
            piece[post] = root;
            post = next;
        }
        return root;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const MARK_NAMES: readonly SideMark[] = ['unknown', 'fence', 'cross'];
const MARK_STATES: Readonly<Record<SideMark, number>> = { unknown: UNKNOWN, fence: FENCE, cross: CROSS };
