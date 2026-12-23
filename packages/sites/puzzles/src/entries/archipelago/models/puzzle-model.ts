import type { ArchipelagoPuzzle } from './archipelago-puzzle';
import { MOST_UNDOS } from './model-constants';
import { type PuzzleSave, readPuzzleSave, writePuzzleSave } from './puzzle-save';
import { createUndoHistory } from './undo-history';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How an island's number stands: still open, met by the bridges that reach it, or broken by too many. */
export type IslandState = 'open' | 'met' | 'broken';

/**
 * One sea being bridged: the bridges the player has built on its links.
 * The player builds bridges a stroke at a time, and the puzzle is solved
 * once every link has its solution's bridges. Every stroke can be undone,
 * back to the start of the visit. Once the puzzle is solved, it takes no
 * more changes.
 *
 * It points out what breaks a rule, as the bridges are built. An island's
 * number is met when exactly that many bridges reach it, and broken when
 * more do. Bridges that cross are a clash. And a group of islands joined by
 * bridges, each with all its bridges, while islands outside it are left,
 * is cut off, while the puzzle isn't solved.
 */
export interface PuzzleModel {
    /** The sea being bridged. */
    readonly puzzle: ArchipelagoPuzzle;
    /** How many bridges `link` has: 0, 1 or 2. */
    readonly bridgesAt: (link: number) => number;
    /** Whether `link` has bridges, and crosses a link that has bridges too. */
    readonly isCrossingAt: (link: number) => boolean;
    /** Whether `link` has bridges, in a group of islands that is cut off from the rest. */
    readonly isCutOffAt: (link: number) => boolean;
    /** How `island`'s number stands. */
    readonly islandStateAt: (island: number) => IslandState;
    /** Whether every link has its solution's bridges. */
    readonly isSolved: boolean;
    /** How many strokes undo can take back. */
    readonly undoCount: number;
    /** A count that rises with every change and every undo, so that progress can be kept, and the sea redrawn, as it changes. */
    readonly changes: number;
    /** Bridges built and links cleared, changes that broke a rule, and strokes undone, since the puzzle opened. */
    readonly bridgesBuilt: number;
    readonly linksCleared: number;
    readonly clashesMade: number;
    readonly undosDone: number;
    /** Bridges built in the stroke being made, or the last one. */
    readonly strokeBridges: number;
    /** The link changed last, or -1. */
    readonly lastChangedLink: number;

    /** Starts a stroke: the changes until it finishes are undone together. */
    startStroke: () => void;
    /** Gives `link` `count` bridges, 0, 1 or 2, as part of the stroke being made, or as a stroke of its own if none is. */
    setBridges: (link: number, count: number) => void;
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
    readonly puzzle: ArchipelagoPuzzle;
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

/** Creates a puzzle with no bridges built, or as it was saved. */
export function createPuzzleModel(options: PuzzleModelOptions): PuzzleModel {
    const { puzzle } = options;
    const { chart, solution } = puzzle;
    const { islandCount, clues, linkCount, linkIslandA, linkIslandB, islandLinks, crossStarts, crossLinks } = chart;
    const bridges = readPuzzleSave(options.saved, puzzle) ?? new Int8Array(linkCount);
    const history = createUndoHistory({ bridges, mostUndos: MOST_UNDOS });

    // What the bridges mean, worked out as they change, since views ask about them every frame
    const crossing = new Uint8Array(linkCount);
    const cutOff = new Uint8Array(linkCount);
    const islandStates: IslandState[] = Array.from({ length: islandCount }, () => 'open');
    const group = new Int32Array(islandCount);
    const groupSize = new Int32Array(islandCount);
    const groupFull = new Uint8Array(islandCount);
    let clashCount = 0;
    let isSolved = false;

    let isStroking = false;
    let changes = 0;
    let bridgesBuilt = 0;
    let linksCleared = 0;
    let clashesMade = 0;
    let undosDone = 0;
    let strokeBridges = 0;
    let lastChangedLink = -1;
    findWhatBridgesMean();

    const model: PuzzleModel = {
        puzzle,
        bridgesAt: (link) => bridges[link],
        isCrossingAt: (link) => crossing[link] === 1,
        isCutOffAt: (link) => cutOff[link] === 1,
        islandStateAt: (island) => islandStates[island],
        get isSolved() { return isSolved; },
        get undoCount() { return history.count; },
        get changes() { return changes; },
        get bridgesBuilt() { return bridgesBuilt; },
        get linksCleared() { return linksCleared; },
        get clashesMade() { return clashesMade; },
        get undosDone() { return undosDone; },
        get strokeBridges() { return strokeBridges; },
        get lastChangedLink() { return lastChangedLink; },
        startStroke() {
            if (isStroking || isSolved) return;
            isStroking = true;
            strokeBridges = 0;
            history.start();
        },
        setBridges(link, count) {
            if (isSolved || link < 0 || link >= linkCount || count < 0 || count > 2 || bridges[link] === count) return;
            const isOwnStroke = !isStroking;
            if (isOwnStroke) model.startStroke();
            history.keepLink(link);
            const before = bridges[link];
            bridges[link] = count;
            lastChangedLink = link;
            if (count > before) {
                bridgesBuilt++;
                strokeBridges++;
            }
            else linksCleared++;
            const clashesBefore = clashCount;
            findWhatBridgesMean();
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
            findWhatBridgesMean();
            undosDone++;
            changes++;
        },
        save: () => writePuzzleSave(puzzle, bridges),
    };
    return model;

    /** Works out the islands' states, the crossings, the groups cut off, and whether the puzzle is solved, from the bridges. */
    function findWhatBridgesMean(): void {
        isSolved = true;
        for (let link = 0; link < linkCount && isSolved; link++) if (bridges[link] !== solution[link]) isSolved = false;
        clashCount = 0;
        findIslandStates();
        findCrossings();
        findCutOff();
    }

    function findIslandStates(): void {
        for (let island = 0; island < islandCount; island++) {
            const built = countBridges(island);
            islandStates[island] = built > clues[island] ? 'broken' : built === clues[island] ? 'met' : 'open';
            if (built > clues[island]) clashCount++;
        }
    }

    function findCrossings(): void {
        crossing.fill(0);
        for (let link = 0; link < linkCount; link++) {
            if (bridges[link] === 0) continue;
            for (let i = crossStarts[link]; i < crossStarts[link + 1]; i++) {
                if (bridges[crossLinks[i]] === 0) continue;
                crossing[link] = 1;
                // Each pair counts once, from its link across
                if (link < crossLinks[i]) clashCount++;
            }
        }
    }

    /** Finds the groups of islands joined by bridges whose islands all have their bridges. Unless the puzzle is solved, or the group is every island, each is cut off. */
    function findCutOff(): void {
        cutOff.fill(0);
        if (isSolved) return;
        for (let island = 0; island < islandCount; island++) group[island] = island;
        for (let link = 0; link < linkCount; link++) {
            if (bridges[link] === 0) continue;
            const a = findGroup(linkIslandA[link]);
            const b = findGroup(linkIslandB[link]);
            if (a !== b) group[a] = b;
        }
        groupSize.fill(0);
        groupFull.fill(1);
        for (let island = 0; island < islandCount; island++) {
            const root = findGroup(island);
            groupSize[root]++;
            if (islandStates[island] !== 'met') groupFull[root] = 0;
        }
        for (let link = 0; link < linkCount; link++) {
            if (bridges[link] === 0) continue;
            const root = findGroup(linkIslandA[link]);
            if (groupFull[root] === 1 && groupSize[root] < islandCount) cutOff[link] = 1;
        }
        // Each group cut off counts as one clash
        for (let island = 0; island < islandCount; island++) {
            if (group[island] === island && groupSize[island] > 1 && groupFull[island] === 1 && groupSize[island] < islandCount) clashCount++;
        }
    }

    function countBridges(island: number): number {
        let built = 0;
        for (let i = 0; i < 4; i++) {
            const link = islandLinks[island * 4 + i];
            if (link >= 0) built += bridges[link];
        }
        return built;
    }

    function findGroup(island: number): number {
        let root = island;
        while (group[root] !== root) root = group[root];
        while (group[island] !== root) {
            const next = group[island];
            group[island] = root;
            island = next;
        }
        return root;
    }
}
