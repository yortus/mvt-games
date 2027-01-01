// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A cam that turns under a roller. The roller is on the foot of an upright
 * rod, and rides on the cam's edge, so the rod rises and falls by the cam's
 * shape. Whatever the rod works moves the same way. The visitor can pull the
 * edge into another shape.
 *
 * Lengths are in units of the furthest that the edge can be from the middle.
 * On the picture's axes here, y points up.
 */
export interface CamModel {
    /** How far out the edge is, at `EDGE_POINTS` places round it, anticlockwise. */
    readonly edge: Readonly<Float64Array>;
    /** How many times the edge has changed. */
    readonly edgeVersion: number;
    /** How far the cam has turned, in radians, anticlockwise. */
    readonly turn: number;
    /** How high above the cam's middle the middle of the roller is. */
    readonly rodHeight: number;
    /** How high the rod was, at one place after another as the cam turned, from the latest. */
    readonly rodHeightBefore: (steps: number) => number;
    /** How far the cam has turned since the latest of those, as a share of the way to the next. */
    readonly shareOfStep: number;
    /** Which of `CAM_SHAPES` it is, or -1 once the visitor has changed it. */
    readonly shapeIndex: number;
    readonly chooseShape: (index: number) => void;
    turnsPerMinute: number;
    /** Whether the visitor has hold of it, which stops it turning. */
    isHeld: boolean;
    /** Brings the edge to a place, from the cam's middle, and the edge beside it part of the way. */
    readonly pullEdgeTo: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the cam, in the first of its shapes, with a few turns behind it. */
export function createCamModel(): CamModel {
    const edge = new Float64Array(EDGE_POINTS);
    /** The rod's heights, going round and round. */
    const heights = new Float32Array(STEPS_KEPT);
    let latest = 0;
    let edgeVersion = 0;
    let shapeIndex = 0;
    let turn = 0;
    let steps = 0;
    let rodHeight = 0;
    let turnsPerMinute = 14;
    let isHeld = false;

    chooseShape(0);
    for (let i = 0; i < STEPS_KEPT; i++) turnBy(STEP);

    return {
        edge,
        get edgeVersion() {
            return edgeVersion;
        },
        get turn() {
            return turn;
        },
        get rodHeight() {
            return rodHeight;
        },
        rodHeightBefore: (before) => heights[(latest - before + STEPS_KEPT) % STEPS_KEPT],
        get shareOfStep() {
            return steps;
        },
        get shapeIndex() {
            return shapeIndex;
        },
        chooseShape,
        get turnsPerMinute() {
            return turnsPerMinute;
        },
        set turnsPerMinute(value) {
            turnsPerMinute = value;
        },
        get isHeld() {
            return isHeld;
        },
        set isHeld(value) {
            isHeld = value;
        },
        pullEdgeTo(x, y) {
            const out = Math.min(FURTHEST_OUT, Math.max(CLOSEST_IN, Math.hypot(x, y)));
            const at = wrap(Math.atan2(y, x) - turn) / POINT_ANGLE;
            const nearest = Math.round(at);
            const pull = out - edge[nearest % EDGE_POINTS];
            const reach = Math.ceil((3 * PULL_WIDTH) / POINT_ANGLE);
            for (let i = nearest - reach; i <= nearest + reach; i++) {
                const point = (i + EDGE_POINTS) % EDGE_POINTS;
                const aside = ((i - at) * POINT_ANGLE) / PULL_WIDTH;
                edge[point] = Math.min(FURTHEST_OUT, Math.max(CLOSEST_IN, edge[point] + pull * Math.exp(-aside * aside)));
            }
            shapeIndex = -1;
            edgeVersion++;
            rodHeight = findRodHeight();
        },
        update(deltaMs) {
            if (!isHeld) turnBy((deltaMs / 60_000) * turnsPerMinute * 2 * Math.PI);
        },
    };

    function chooseShape(index: number): void {
        shapeIndex = index;
        for (let i = 0; i < EDGE_POINTS; i++) edge[i] = CAM_SHAPES[index].findEdge(i * POINT_ANGLE);
        edgeVersion++;
        rodHeight = findRodHeight();
    }

    function turnBy(radians: number): void {
        let left = radians;
        while (left > 0) {
            const next = Math.min(left, (1 - steps) * STEP);
            turn = wrap(turn + next);
            steps += next / STEP;
            left -= next;
            rodHeight = findRodHeight();
            if (steps < 1 - 1e-9) continue;
            steps = 0;
            latest = (latest + 1) % STEPS_KEPT;
            heights[latest] = rodHeight;
        }
    }

    /** Finds how high the roller sits: as low as it can be, straight above the middle, with no part of the edge inside it. */
    function findRodHeight(): number {
        const above = (Math.PI / 2 - turn) / POINT_ANGLE;
        const reach = Math.ceil(Math.asin(ROLLER_RADIUS / CLOSEST_IN) / POINT_ANGLE);
        let height = 0;
        for (let i = Math.floor(above) - reach; i <= Math.ceil(above) + reach; i++) {
            const angle = (i - above) * POINT_ANGLE;
            const out = edge[((i % EDGE_POINTS) + EDGE_POINTS) % EDGE_POINTS];
            const aside = out * Math.sin(angle);
            if (Math.abs(aside) < ROLLER_RADIUS) height = Math.max(height, out * Math.cos(angle) + Math.sqrt(ROLLER_RADIUS ** 2 - aside * aside));
        }
        return height;
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const EDGE_POINTS = 240;
export const ROLLER_RADIUS = 0.11;
export const CLOSEST_IN = 0.3;
export const FURTHEST_OUT = 1;
/** How far the cam turns from one height that's kept to the next, and how many are kept. */
export const STEP = Math.PI / 60;
export const STEPS_KEPT = 300;

/** The shapes to start from. Each returns how far out the edge is, by the angle from where it starts. */
export const CAM_SHAPES: readonly { readonly name: string; readonly findEdge: (angle: number) => number }[] = [
    { name: 'Egg', findEdge: (angle) => 0.45 + 0.5 * Math.max(0, Math.cos(angle / 1.0)) ** 2 },
    // It rises as steadily as it falls
    { name: 'Heart', findEdge: (angle) => 0.36 + 0.6 * (Math.abs(angle - Math.PI) / Math.PI) },
    { name: 'Snail', findEdge: (angle) => 0.36 + 0.6 * (angle / (2 * Math.PI)) },
    { name: 'Clover', findEdge: (angle) => 0.7 + 0.22 * Math.cos(4 * angle) },
];

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const POINT_ANGLE = (2 * Math.PI) / EDGE_POINTS;
/** How far round to each side a pull reaches, in radians, before it's down to about a third. */
const PULL_WIDTH = 0.2;

function wrap(radians: number): number {
    const whole = 2 * Math.PI;
    return ((radians % whole) + whole) % whole;
}
