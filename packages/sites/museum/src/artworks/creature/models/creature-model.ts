import { CREATURES, DRAWING_SIZE } from './creatures';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One small drawing, which can be changed at any time, and a walk that's worked out from it. */
export interface CreatureModel {
    /** The number of each square's colour, a row at a time from the top. 0 is empty. */
    readonly drawing: Uint8Array;
    /** The drawing as it is at this step of its walk. */
    readonly walking: Uint8Array;
    /** Goes up when either of them changes. */
    readonly version: number;
    /** How far it has walked, in squares. */
    readonly distance: number;
    /** Which creature the drawing started from, or -1 once it has been cleared. */
    readonly creatureIndex: number;
    /** The colour that's chosen to draw with. */
    colour: number;
    readonly draw: (column: number, row: number) => void;
    readonly startFrom: (creatureIndex: number) => void;
    readonly clear: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCreatureModel(): CreatureModel {
    const drawing = new Uint8Array(DRAWING_SIZE * DRAWING_SIZE);
    const walking = new Uint8Array(DRAWING_SIZE * DRAWING_SIZE);
    let creatureIndex = 0;
    let colour = START_COLOUR;
    let version = 0;
    let distance = 0;
    let step = 0;
    copyCreature();

    return {
        drawing,
        walking,
        get version() {
            return version;
        },
        get distance() {
            return distance;
        },
        get creatureIndex() {
            return creatureIndex;
        },
        get colour() {
            return colour;
        },
        set colour(value) {
            colour = value;
        },
        draw(column, row) {
            if (column < 0 || column >= DRAWING_SIZE || row < 0 || row >= DRAWING_SIZE) return;
            const place = row * DRAWING_SIZE + column;
            if (drawing[place] === colour) return;
            drawing[place] = colour;
            takePose();
        },
        startFrom(index) {
            creatureIndex = index;
            copyCreature();
        },
        clear() {
            creatureIndex = -1;
            drawing.fill(0);
            takePose();
        },

        update(deltaMs) {
            distance += (SQUARES_PER_SECOND * deltaMs) / 1000;
            const nextStep = Math.floor(distance / SQUARES_PER_STEP) % STEP_COUNT;
            if (nextStep === step) return;
            step = nextStep;
            takePose();
        },
    };

    function copyCreature(): void {
        const { rows } = CREATURES[creatureIndex];
        for (let i = 0; i < drawing.length; i++) {
            const square = rows[Math.floor(i / DRAWING_SIZE)][i % DRAWING_SIZE];
            drawing[i] = square === '.' ? 0 : Number(square);
        }
        takePose();
    }

    /**
     * Copies the drawing as it is at this step. The bottom four rows are cut
     * into four parts, which stand for its legs. Two of them lift a square
     * and swing forward while the other two stay down, and then they change
     * over. In between, all four are down and the body sinks a square.
     */
    function takePose(): void {
        version++;
        const isPassing = step % 2 === 0;
        const liftedPair = step === 1 ? 0 : 1;
        const sink = isPassing ? 0 : 1;
        walking.fill(0);
        for (let row = 0; row < DRAWING_SIZE; row++) {
            for (let column = 0; column < DRAWING_SIZE; column++) {
                const square = drawing[row * DRAWING_SIZE + column];
                if (square === 0) continue;
                if (row < LEG_ROW) {
                    walking[Math.min(DRAWING_SIZE - 1, row + sink) * DRAWING_SIZE + column] = square;
                    continue;
                }
                const isLifted = !isPassing && (column >> 2) % 2 === liftedPair;
                const toColumn = Math.min(DRAWING_SIZE - 1, column + (isLifted ? 1 : 0));
                walking[(row - (isLifted ? 1 : 0)) * DRAWING_SIZE + toColumn] = square;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The first of the rows that hold its legs. */
const LEG_ROW = 12;
const STEP_COUNT = 4;
const SQUARES_PER_SECOND = 9;
const SQUARES_PER_STEP = 1.5;
/** White, which shows on every creature. */
const START_COLOUR = 4;
