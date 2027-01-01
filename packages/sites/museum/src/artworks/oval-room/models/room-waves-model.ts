// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A place in the room, in metres east and south of its middle. */
export interface RoomPlace {
    readonly x: number;
    readonly y: number;
}

/** A shape that the room can be. */
export interface RoomShape {
    readonly name: string;
    readonly isInside: (x: number, y: number) => boolean;
    /** How far to each side of the middle the knock and the ear are, to start with. In the oval, these are its foci. */
    readonly spotOut: number;
}

/**
 * Sound in a room, seen from above and slowed down (`SLOWDOWN`). A knock on
 * the floor sends out a wave, which bounces off the walls until it dies away.
 * Nothing says where the sound gathers. That comes from the walls.
 *
 * An ear stands in the room. The model follows how strongly the air moves
 * there, and counts an arrival each time that comes to a peak. So a wave is
 * heard whenever it passes the ear, and most strongly where it gathers.
 *
 * If it's left alone, it knocks by itself every so often. After a while the
 * ear goes back to where it started too.
 */
export interface RoomWavesModel {
    /** Which of `SHAPES` the room is. A new one starts with a knock of its own. */
    shapeIndex: number;
    /** How far the air is squeezed or stretched in each cell, a row at a time from the north west. */
    readonly pressures: Float32Array;
    readonly ear: RoomPlace;
    /** Where the last knock was. */
    readonly knock: RoomPlace;
    /** How long ago that was. */
    readonly msSinceKnock: number;
    /** How many times a wave has reached the ear. */
    readonly arrivalCount: number;
    /** How strong the last one was. A wave that gathers at a focus of the oval is about 1. */
    readonly arrivalStrength: number;
    /** What the ear has heard lately: a ring of `TRACE_LENGTH` pressures. */
    readonly trace: Float32Array;
    /** Where the next pressure goes in `trace`, which is also where the oldest one is. */
    readonly traceStart: number;
    /** Knocks at a place, if it's inside the room. */
    readonly knockAt: (x: number, y: number) => void;
    /** Moves the ear, and keeps it inside the room. */
    readonly moveEar: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the oval room, with an ear at one focus, just as there's a knock at the other. */
export function createRoomWavesModel(): RoomWavesModel {
    let pressures: Float32Array = new Float32Array(COLUMNS * ROWS);
    let before: Float32Array = new Float32Array(COLUMNS * ROWS);
    // A wall cuts through the cells along it. How open each one is, and each side between two of them, is worked out from
    // the wall's own shape. Without that, the wave would scatter off the corners of the cells
    /** How much air passes between a cell and the one to its east, and the one to its south, from 0 to 1. */
    const eastGaps = new Float32Array(COLUMNS * ROWS);
    const southGaps = new Float32Array(COLUMNS * ROWS);
    /** How much further the same push moves a cell's pressure because of its size. A whole cell's is 1. */
    const quickness = new Float32Array(COLUMNS * ROWS);
    /** The cells that are at least partly inside the room, in order. Only the first `insideCount` are in use. */
    const inside = new Int32Array(COLUMNS * ROWS);
    let insideCount = 0;
    const trace = new Float32Array(TRACE_LENGTH);
    let traceStart = 0;
    const ear = { x: 0, y: 0 };
    const knock = { x: 0, y: 0 };
    let shapeIndex = 0;
    let stepCount = 0;
    /** Time that has passed, and hasn't been worked out yet. */
    let msOwed = 0;
    let msSinceKnock = 0;
    let msSinceTouch = 0;
    let arrivalCount = 0;
    let arrivalStrength = 0;
    /** How strongly the air moves at the ear, evened out over about the length of a wave. */
    let power = 0;
    let peakPower = 0;
    let lowPower = 0;
    let isRising = true;
    build();

    return {
        get shapeIndex() {
            return shapeIndex;
        },
        set shapeIndex(value) {
            shapeIndex = value;
            msSinceTouch = 0;
            build();
        },
        get pressures() {
            return pressures;
        },
        ear,
        knock,
        get msSinceKnock() {
            return msSinceKnock;
        },
        get arrivalCount() {
            return arrivalCount;
        },
        get arrivalStrength() {
            return arrivalStrength;
        },
        trace,
        get traceStart() {
            return traceStart;
        },
        knockAt(x, y) {
            if (!SHAPES[shapeIndex].isInside(x, y)) return;
            msSinceTouch = 0;
            startKnock(x, y);
        },
        moveEar(x, y) {
            msSinceTouch = 0;
            placeEar(x, y);
        },
        update(deltaMs) {
            if (deltaMs === 0) return;
            msSinceKnock += deltaMs;
            msSinceTouch += deltaMs;
            if (msSinceTouch >= LEFT_ALONE_MS) moveEarHome(deltaMs);
            if (msSinceKnock >= KNOCK_GAP_MS) startKnock(-SHAPES[shapeIndex].spotOut, 0);
            msOwed += deltaMs;
            while (msOwed >= STEP_MS) {
                msOwed -= STEP_MS;
                step();
            }
        },
    };

    /** Puts up the walls of the room's shape, and starts again with a knock. */
    function build(): void {
        const { isInside, spotOut } = SHAPES[shapeIndex];
        insideCount = 0;
        for (let row = 0; row < ROWS; row++) {
            for (let column = 0; column < COLUMNS; column++) {
                const cell = row * COLUMNS + column;
                const [x, y] = [findX(column), findY(row)];
                const cornersInside = countCornersInside(isInside, x, y);
                eastGaps[cell] = southGaps[cell] = quickness[cell] = cornersInside === 4 ? 1 : 0;
                if (cornersInside === 4) inside[insideCount++] = cell;
                // The rest is for the few cells that a wall goes through
                if (cornersInside % 4 === 0) continue;
                let open = 0;
                let openEast = 0;
                let openSouth = 0;
                for (let i = 0; i < SAMPLES; i++) {
                    const aside = ((i + 0.5) / SAMPLES - 0.5) * CELL;
                    if (isInside(x + CELL / 2, y + aside)) openEast++;
                    if (isInside(x + aside, y + CELL / 2)) openSouth++;
                    for (let j = 0; j < SAMPLES; j++) if (isInside(x + aside, y + ((j + 0.5) / SAMPLES - 0.5) * CELL)) open++;
                }
                eastGaps[cell] = openEast / SAMPLES;
                southGaps[cell] = openSouth / SAMPLES;
                quickness[cell] = SAMPLES ** 2 / Math.max(1, open);
                if (open > 0) inside[insideCount++] = cell;
            }
        }
        for (let i = 0; i < insideCount; i++) {
            const cell = inside[i];
            const gaps = eastGaps[cell] + eastGaps[cell - 1] + southGaps[cell] + southGaps[cell - COLUMNS];
            quickness[cell] = Math.min(quickness[cell], QUICKEST / Math.max(gaps, 1 / SAMPLES));
        }
        pressures.fill(0);
        before.fill(0);
        trace.fill(0);
        power = 0;
        peakPower = 0;
        lowPower = 0;
        isRising = true;
        ear.x = spotOut;
        ear.y = 0;
        startKnock(-spotOut, 0);
    }

    /** Squeezes the air at a place, and stretches it just as much in a ring round that, so the wave leaves nothing behind it. */
    function startKnock(x: number, y: number): void {
        knock.x = x;
        knock.y = y;
        msSinceKnock = 0;
        let pushed = 0;
        let weights = 0;
        for (let i = 0; i < insideCount; i++) {
            const far = measureKnock(inside[i], x, y);
            const weight = Math.exp(-far);
            pushed += weight * (1 - far);
            weights += weight;
        }
        // Beside a wall, part of the ring is missing. What's left over is shared out
        const spare = pushed / weights;
        for (let i = 0; i < insideCount; i++) {
            const cell = inside[i];
            const far = measureKnock(cell, x, y);
            if (far > FURTHEST) continue;
            const push = Math.exp(-far) * (1 - far - spare);
            pressures[cell] += push;
            before[cell] += push;
        }
    }

    /** The wave equation, one step on. Air doesn't pass through a wall, so the wave bounces back from it. */
    function step(): void {
        const now = pressures;
        const next = before;
        for (let i = 0; i < insideCount; i++) {
            const cell = inside[i];
            const here = now[cell];
            const pull = eastGaps[cell - 1] * (now[cell - 1] - here) + eastGaps[cell] * (now[cell + 1] - here)
                + southGaps[cell - COLUMNS] * (now[cell - COLUMNS] - here) + southGaps[cell] * (now[cell + COLUMNS] - here);
            next[cell] = here + KEPT * (here - next[cell]) + COURANT * COURANT * quickness[cell] * pull;
        }
        pressures = next;
        before = now;
        stepCount++;
        listen();
    }

    function listen(): void {
        const pressure = pressures[findCell(ear.x, ear.y)];
        if (stepCount % STEPS_PER_TRACE === 0) {
            trace[traceStart] = pressure;
            traceStart = (traceStart + 1) % TRACE_LENGTH;
        }
        power += (pressure * pressure - power) * EVENING;
        if (isRising) {
            peakPower = Math.max(peakPower, power);
            if (peakPower < FAINTEST || power > PAST_PEAK * peakPower) return;
            isRising = false;
            lowPower = power;
            arrivalStrength = Math.sqrt(peakPower / FOCUS_POWER);
            arrivalCount++;
        }
        else {
            lowPower = Math.min(lowPower, power);
            if (power < FAINTEST / 2 || power > RISE * lowPower) {
                isRising = true;
                peakPower = 0;
            }
        }
    }

    /** Moves the ear to a place, or if that's in a wall, to the last place on the way there from the middle. */
    function placeEar(x: number, y: number): void {
        const { isInside } = SHAPES[shapeIndex];
        let share = 1;
        while (share > 0 && !isInside(x * share * EAR_ROOM, y * share * EAR_ROOM)) share -= 0.01;
        ear.x = x * share;
        ear.y = y * share;
    }

    function moveEarHome(deltaMs: number): void {
        const share = 1 - Math.exp(-deltaMs / GO_HOME_MS);
        placeEar(ear.x + (SHAPES[shapeIndex].spotOut - ear.x) * share, ear.y * (1 - share));
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Half the length of the oval, and half its width, in metres. They're those of the Sound gallery itself. */
const HALF_LENGTH = 7.2;
const HALF_WIDTH = 5;

export const SHAPES: readonly RoomShape[] = [
    { name: 'Oval', isInside: (x, y) => (x / HALF_LENGTH) ** 2 + (y / HALF_WIDTH) ** 2 < 1, spotOut: Math.sqrt(HALF_LENGTH ** 2 - HALF_WIDTH ** 2) },
    { name: 'Round', isInside: (x, y) => Math.hypot(x, y) < HALF_WIDTH, spotOut: HALF_WIDTH / 2 },
    { name: 'Square', isInside: (x, y) => Math.max(Math.abs(x), Math.abs(y)) < HALF_WIDTH, spotOut: HALF_WIDTH / 2 },
];

/** The cells that the air is divided into, and how wide each one is, in metres. */
export const COLUMNS = 180;
export const ROWS = 128;
export const CELL = 0.0875;
/** How much slower the sound goes than it would in a real room. */
export const SLOWDOWN = 60;
/** How many of `trace` there are: about six seconds of them. */
export const TRACE_LENGTH = 260;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** In metres a second. */
const SPEED_OF_SOUND = 343;
/** How much of a cell the wave crosses in a step. The sums stop working above 0.7. */
const COURANT = 0.5;
const STEP_MS = (1000 * COURANT * CELL * SLOWDOWN) / SPEED_OF_SOUND;
/** How many places are tried along each side of a cell, to find how open it is. */
const SAMPLES = 16;
/** The sums stop working for a tiny cell with wide gaps, above 8. */
const QUICKEST = 7;
/** How much of its movement the air keeps from one step to the next. */
const KEPT = 0.9975;
/** How wide a knock is, in metres. */
const KNOCK_WIDTH = 0.3;
/** A knock is too weak to matter beyond this, as `measureKnock` counts it. */
const FURTHEST = 12;

const STEPS_PER_TRACE = 3;
/** How much of the way `power` goes to its newest value in each step. */
const EVENING = 1 - Math.exp(-STEP_MS / 110);
/** The peak of `power` for a wave that gathers at a focus of the oval. */
const FOCUS_POWER = 0.041;
const FAINTEST = 0.0002;
/** A wave has reached its peak once the power is down to this much of it. */
const PAST_PEAK = 0.6;
/** How many times its lowest the power rises to before another wave has come. */
const RISE = 2;
/** Keeps the ear off the walls. */
const EAR_ROOM = 1.05;

const KNOCK_GAP_MS = 9500;
const LEFT_ALONE_MS = 20000;
const GO_HOME_MS = 700;

function findX(column: number): number {
    return (column + 0.5 - COLUMNS / 2) * CELL;
}

function findY(row: number): number {
    return (row + 0.5 - ROWS / 2) * CELL;
}

function countCornersInside(isInside: RoomShape['isInside'], x: number, y: number): number {
    let count = 0;
    for (const aside of [-CELL / 2, CELL / 2]) for (const down of [-CELL / 2, CELL / 2]) if (isInside(x + aside, y + down)) count++;
    return count;
}

function findCell(x: number, y: number): number {
    return Math.floor(y / CELL + ROWS / 2) * COLUMNS + Math.floor(x / CELL + COLUMNS / 2);
}

/** How far a cell is from a knock: the square of the distance, against the square of the knock's width. */
function measureKnock(cell: number, x: number, y: number): number {
    const dx = findX(cell % COLUMNS) - x;
    const dy = findY(Math.floor(cell / COLUMNS)) - y;
    return (dx * dx + dy * dy) / (KNOCK_WIDTH * KNOCK_WIDTH);
}
