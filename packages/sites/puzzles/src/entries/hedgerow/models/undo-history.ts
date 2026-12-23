// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The actions a puzzle can take back, newest last, each as the sides it
 * changed were before it. An action is made in three parts: `start`, then
 * `keepSide` for each side it is about to change, then `finish`.
 */
export interface UndoHistory {
    /** How many actions can be taken back. */
    readonly count: number;
    /** Starts an action. */
    start: () => void;
    /** Keeps `side`'s mark as it is, before the action changes it, the first time the action touches it. */
    keepSide: (side: number) => void;
    /** Finishes the action, and keeps it, if it changed anything. Returns whether it did. */
    finish: () => boolean;
    /** Takes back the last action, putting its sides' marks back as they were. Returns the sides it put back, or undefined if there was nothing to take back. */
    undo: () => readonly number[] | undefined;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface UndoHistoryOptions {
    /** The marks on the puzzle's sides, which actions change, and undo puts back. */
    readonly marks: Uint8Array;
    /** The most actions kept. The oldest goes as another comes. */
    readonly mostUndos: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a history with nothing to take back. */
export function createUndoHistory(options: UndoHistoryOptions): UndoHistory {
    const { marks, mostUndos } = options;
    const actions: Action[] = [];
    // The action being made: the sides it changes, and their marks before it
    let sides: number[] = [];
    let sideMarks: number[] = [];

    return {
        get count() { return actions.length; },
        start() {
            sides = [];
            sideMarks = [];
        },
        keepSide(side) {
            if (sides.includes(side)) return;
            sides.push(side);
            sideMarks.push(marks[side]);
        },
        finish() {
            // A side marked and then taken back within the action leaves nothing to undo
            const changed: number[] = [];
            const before: number[] = [];
            for (let i = 0; i < sides.length; i++) {
                if (marks[sides[i]] === sideMarks[i]) continue;
                changed.push(sides[i]);
                before.push(sideMarks[i]);
            }
            sides = [];
            sideMarks = [];
            if (changed.length === 0) return false;
            actions.push({ sides: changed, marks: before });
            if (actions.length > mostUndos) actions.shift();
            return true;
        },
        undo() {
            const action = actions.pop();
            if (action === undefined) return undefined;
            for (let i = 0; i < action.sides.length; i++) marks[action.sides[i]] = action.marks[i];
            return action.sides;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface Action {
    readonly sides: readonly number[];
    readonly marks: readonly number[];
}
