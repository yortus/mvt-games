import { MOST_UNDOS } from './model-constants';
import type { HedgerowPuzzle } from './hedgerow-puzzle';
import { type PuzzleSave, readPuzzleSave, writePuzzleSave } from './puzzle-save';
import { CROSS, HEDGE, UNKNOWN } from './side-states';
import { createUndoHistory } from './undo-history';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the player has marked a side as: nothing yet, hedge, or crossed out, as a note that the hedge doesn't run there. */
export type SideMark = 'unknown' | 'hedge' | 'cross';

/** How a square's clue stands: still open, met by the hedge round it, or broken by it. A square without a clue is always open. */
export type ClueState = 'open' | 'met' | 'broken';

/**
 * One field being hedged: the marks the player has made on its sides.
 * The player marks sides as hedge or crosses, a stroke at a time, and the
 * puzzle is solved once the hedge is its solution's. Every stroke can be
 * undone, back to the start of the visit. Once the puzzle is solved, it
 * takes no more marks.
 *
 * It points out what breaks a rule, as the marks are made. A post breaks
 * one with three or four sides hedged, or with one hedged and every other
 * crossed out, a dead end. A clue is met when the hedge round its square
 * makes it exactly, a 0 once its sides are crossed out, and broken when it
 * has too much hedge round it, or too many crosses to make it. And a hedge that closes a loop, while the
 * puzzle isn't solved, is the wrong loop.
 *
 * It also works out which squares the marks show are inside the field.
 * The ground round the grid is outside it. A side of hedge between two
 * squares puts them on opposite sides of the hedge, and a cross puts them
 * on the same side. So a square joined to the ground round the grid by a
 * chain of sides marked, hedge or cross, is known to be inside or outside.
 * Where the marks contradict each other, nothing they join is known.
 */
export interface PuzzleModel {
    /** The field being hedged. */
    readonly puzzle: HedgerowPuzzle;
    readonly markAt: (side: number) => SideMark;
    /** Whether `post`'s sides break a rule. */
    readonly isClashAt: (post: number) => boolean;
    /** Whether `side` is hedged, and part of a loop that closed while the puzzle isn't solved. */
    readonly isWrongLoopAt: (side: number) => boolean;
    /** How `cell`'s clue stands. */
    readonly clueStateAt: (cell: number) => ClueState;
    /** Whether the marks show that `cell` is inside the field. */
    readonly isInsideAt: (cell: number) => boolean;
    /** Whether the hedge marked is the solution's. */
    readonly isSolved: boolean;
    /** How many strokes undo can take back. */
    readonly undoCount: number;
    /** A count that rises with every mark and every undo, so that progress can be kept, and the field redrawn, as it changes. */
    readonly changes: number;
    /** Hedges and crosses marked, marks taken off, marks that broke a rule, and strokes undone, since the puzzle opened. */
    readonly hedgesMarked: number;
    readonly crossesMarked: number;
    readonly marksCleared: number;
    readonly clashesMade: number;
    readonly undosDone: number;
    /** Hedges marked in the stroke being made, or the last one. */
    readonly strokeHedges: number;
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
    readonly puzzle: HedgerowPuzzle;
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
    const pieceHedges = new Int32Array(postCount);
    // The squares the marks join, and the ground round the grid, numbered after them. Each is joined to another, until
    // one joined to itself stands for its group, and holds whether it is on the other side of the hedge from that one
    const outside = cellCount;
    const region = new Int32Array(cellCount + 1);
    const regionFlip = new Uint8Array(cellCount + 1);
    const regionClash = new Uint8Array(cellCount + 1);
    const inside = new Uint8Array(cellCount);
    // The side of the hedge the last square found was on, from the one standing for its group
    let foundFlip = 0;
    let clashCount = 0;
    let isSolved = false;

    let isStroking = false;
    let changes = 0;
    let hedgesMarked = 0;
    let crossesMarked = 0;
    let marksCleared = 0;
    let clashesMade = 0;
    let undosDone = 0;
    let strokeHedges = 0;
    let lastMarkedSide = -1;
    findWhatMarksMean();

    const model: PuzzleModel = {
        puzzle,
        markAt: (side) => MARK_NAMES[marks[side]],
        isClashAt: (post) => clashes[post] === 1,
        isWrongLoopAt: (side) => wrongLoops[side] === 1,
        clueStateAt: (cell) => clueStates[cell],
        isInsideAt: (cell) => inside[cell] === 1,
        get isSolved() { return isSolved; },
        get undoCount() { return history.count; },
        get changes() { return changes; },
        get hedgesMarked() { return hedgesMarked; },
        get crossesMarked() { return crossesMarked; },
        get marksCleared() { return marksCleared; },
        get clashesMade() { return clashesMade; },
        get undosDone() { return undosDone; },
        get strokeHedges() { return strokeHedges; },
        get lastMarkedSide() { return lastMarkedSide; },
        startStroke() {
            if (isStroking || isSolved) return;
            isStroking = true;
            strokeHedges = 0;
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
            if (state === HEDGE) {
                hedgesMarked++;
                strokeHedges++;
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
            if ((marks[side] === HEDGE) !== (solution[side] === HEDGE)) isSolved = false;
        }
        clashCount = 0;
        findClashes();
        findClueStates();
        findWrongLoops();
        findInside();
    }

    function findClashes(): void {
        for (let post = 0; post < postCount; post++) {
            let hedges = 0;
            let unknowns = 0;
            for (let i = 0; i < 4; i++) {
                const side = postSides[post * 4 + i];
                if (side < 0) continue;
                if (marks[side] === HEDGE) hedges++;
                else if (marks[side] === UNKNOWN) unknowns++;
            }
            const isClash = !isSolved && (hedges > 2 || (hedges === 1 && unknowns === 0));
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
            let hedges = 0;
            let unknowns = 0;
            for (let i = 0; i < 4; i++) {
                const mark = marks[cellSides[cell * 4 + i]];
                if (mark === HEDGE) hedges++;
                else if (mark === UNKNOWN) unknowns++;
            }
            if (hedges > clue || hedges + unknowns < clue) {
                clueStates[cell] = 'broken';
                clashCount++;
            }
            // A 0 is met from the start, so it counts as met only once its sides are crossed out, or it would fade too soon
            else clueStates[cell] = hedges === clue && (clue > 0 || unknowns === 0) ? 'met' : 'open';
        }
    }

    /** Finds the pieces of hedge, joined at their posts, that close a loop: as many hedges as posts. Unless the puzzle is solved, each is a wrong loop. */
    function findWrongLoops(): void {
        wrongLoops.fill(0);
        if (isSolved) return;
        for (let post = 0; post < postCount; post++) piece[post] = post;
        for (let side = 0; side < sideCount; side++) {
            if (marks[side] !== HEDGE) continue;
            const a = findPiece(sidePostA[side]);
            const b = findPiece(sidePostB[side]);
            if (a !== b) piece[a] = b;
        }
        piecePosts.fill(0);
        pieceHedges.fill(0);
        for (let side = 0; side < sideCount; side++) {
            if (marks[side] !== HEDGE) continue;
            pieceHedges[findPiece(sidePostA[side])]++;
        }
        for (let post = 0; post < postCount; post++) piecePosts[findPiece(post)]++;
        for (let side = 0; side < sideCount; side++) {
            if (marks[side] !== HEDGE) continue;
            const root = findPiece(sidePostA[side]);
            if (pieceHedges[root] >= piecePosts[root]) wrongLoops[side] = 1;
        }
        // Each loop counts as one clash
        for (let post = 0; post < postCount; post++) {
            if (piece[post] === post && pieceHedges[post] > 0 && pieceHedges[post] >= piecePosts[post]) clashCount++;
        }
    }

    /** Works out which squares the marks show are inside the field, by joining the squares on either side of each side marked. */
    function findInside(): void {
        for (let i = 0; i <= cellCount; i++) {
            region[i] = i;
            regionFlip[i] = 0;
            regionClash[i] = 0;
        }
        for (let side = 0; side < sideCount; side++) {
            if (marks[side] === UNKNOWN) continue;
            const a = grid.sideCellA[side] < 0 ? outside : grid.sideCellA[side];
            const b = grid.sideCellB[side] < 0 ? outside : grid.sideCellB[side];
            joinRegions(a, b, marks[side] === HEDGE ? 1 : 0);
        }
        const ground = findRegion(outside);
        const groundFlip = foundFlip;
        for (let cell = 0; cell < cellCount; cell++) {
            const root = findRegion(cell);
            inside[cell] = root === ground && regionClash[root] === 0 && (foundFlip ^ groundFlip) === 1 ? 1 : 0;
        }
    }

    /** Joins the groups of `a` and `b`, on opposite sides of the hedge if `flip` is 1, or the same side if 0. Marks the group as contradicted if they were joined the other way already. */
    function joinRegions(a: number, b: number, flip: number): void {
        const rootA = findRegion(a);
        const flipA = foundFlip;
        const rootB = findRegion(b);
        const flipB = foundFlip;
        if (rootA === rootB) {
            if ((flipA ^ flipB) !== flip) regionClash[rootA] = 1;
            return;
        }
        region[rootA] = rootB;
        regionFlip[rootA] = flipA ^ flipB ^ flip;
        regionClash[rootB] |= regionClash[rootA];
    }

    /** Returns the square standing for `at`'s group, and sets `foundFlip` to whether `at` is on the other side of the hedge from it. */
    function findRegion(at: number): number {
        let root = at;
        let flip = 0;
        while (region[root] !== root) {
            flip ^= regionFlip[root];
            root = region[root];
        }
        // Points every square on the way straight at the one standing for the group, for quicker finds next time
        let node = at;
        let nodeFlip = flip;
        while (region[node] !== root) {
            const next = region[node];
            const nextFlip = nodeFlip ^ regionFlip[node];
            region[node] = root;
            regionFlip[node] = nodeFlip;
            node = next;
            nodeFlip = nextFlip;
        }
        foundFlip = flip;
        return root;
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

const MARK_NAMES: readonly SideMark[] = ['unknown', 'hedge', 'cross'];
const MARK_STATES: Readonly<Record<SideMark, number>> = { unknown: UNKNOWN, hedge: HEDGE, cross: CROSS };
