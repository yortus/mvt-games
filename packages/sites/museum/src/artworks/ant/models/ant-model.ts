// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the ant does on each colour of square, in the order that the colours follow one another. */
export interface AntRules {
    readonly name: string;
    /** `R` for a right turn, and `L` for a left one. */
    readonly turns: string;
}

export const ANT_RULES: readonly AntRules[] = [
    { name: 'Two', turns: 'RL' },
    { name: 'Four', turns: 'LLRR' },
    { name: 'Nine', turns: 'LRRRRRLLR' },
    { name: 'Twelve', turns: 'RRLLLRLLLRRR' },
];

/**
 * An ant on a floor of squares. At each step it turns by the colour of the
 * square that it's on, changes that square to the next colour, and walks one
 * square on. It starts slowly, and gets faster and faster. Once it reaches
 * the edge of the floor it rests, and then starts again on a clean one.
 */
export interface AntModel {
    readonly columns: number;
    readonly rows: number;
    /** The number of each square's colour, a row at a time. */
    readonly colours: Uint8Array;
    /** Where the ant is, in squares, and the way it faces: 0 is up, and then clockwise to 3. */
    readonly column: number;
    readonly row: number;
    readonly facing: number;
    readonly stepCount: number;
    /** How far the ant has ever been from where it started, in squares. */
    readonly reach: number;
    /** Goes up whenever a square changes. */
    readonly version: number;
    /** Which of `ANT_RULES` it follows. To change them starts it again. */
    rulesIndex: number;
    /** How fast it walks, where 1 is as usual. */
    speed: number;
    /** Changes a square to its next colour. */
    readonly paintSquare: (column: number, row: number) => void;
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface AntModelOptions {
    readonly columns: number;
    readonly rows: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createAntModel({ columns, rows }: AntModelOptions): AntModel {
    const colours = new Uint8Array(columns * rows);
    let rulesIndex = 0;
    let speed = 1;
    let column = 0;
    let row = 0;
    let facing = 0;
    let stepCount = 0;
    let reach = 0;
    let version = 0;
    let walkedMs = 0;
    /** Part of a step that's still to come. */
    let stepsDue = 0;
    let restMs = 0;
    startAgain();

    return {
        columns,
        rows,
        colours,
        startAgain,
        get column() {
            return column;
        },
        get row() {
            return row;
        },
        get facing() {
            return facing;
        },
        get stepCount() {
            return stepCount;
        },
        get reach() {
            return reach;
        },
        get version() {
            return version;
        },
        get rulesIndex() {
            return rulesIndex;
        },
        set rulesIndex(value) {
            rulesIndex = value;
            startAgain();
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },

        paintSquare(atColumn, atRow) {
            if (atColumn < 0 || atColumn >= columns || atRow < 0 || atRow >= rows) return;
            changeColour(atRow * columns + atColumn);
        },

        update(deltaMs) {
            if (isAtEdge()) {
                restMs += deltaMs;
                if (restMs >= REST_MS) startAgain();
                return;
            }
            const ms = Math.min(deltaMs, MOST_MS) * speed;
            walkedMs += ms;
            stepsDue += (ms / 1000) * Math.min(MOST_STEPS_A_SECOND, SLOWEST_STEPS_A_SECOND * 2 ** (walkedMs / DOUBLING_MS));
            while (stepsDue >= 1 && !isAtEdge()) {
                stepsDue--;
                step();
            }
        },
    };

    function startAgain(): void {
        colours.fill(0);
        column = Math.floor(columns / 2);
        row = Math.floor(rows / 2);
        facing = 0;
        stepCount = 0;
        reach = 0;
        walkedMs = 0;
        stepsDue = 0;
        restMs = 0;
        version++;
    }

    function step(): void {
        const { turns } = ANT_RULES[rulesIndex];
        const at = row * columns + column;
        facing = (facing + (turns[colours[at]] === 'R' ? 1 : 3)) % 4;
        changeColour(at);
        if (facing === 0) row--;
        else if (facing === 1) column++;
        else if (facing === 2) row++;
        else column--;
        stepCount++;
        reach = Math.max(reach, Math.abs(column - Math.floor(columns / 2)), Math.abs(row - Math.floor(rows / 2)));
    }

    function changeColour(at: number): void {
        colours[at] = (colours[at] + 1) % ANT_RULES[rulesIndex].turns.length;
        version++;
    }

    function isAtEdge(): boolean {
        return column === 0 || row === 0 || column === columns - 1 || row === rows - 1;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How fast it walks at first, how long it takes to go twice as fast, and the fastest that it goes. */
const SLOWEST_STEPS_A_SECOND = 5;
const DOUBLING_MS = 7000;
const MOST_STEPS_A_SECOND = 2400;
const MOST_MS = 100;
const REST_MS = 7000;
