import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most points that a river's course has. */
export const MAX_POINTS = 900;
/** How many of the river's old courses the map shows. */
export const COURSE_COUNT = 24;

/**
 * A river that wanders across a flat valley, 1 deep. Its banks wear away
 * where the water pushes hardest, a little downstream of each bend, so bends
 * grow and move along. Where two bends meet, the river takes the short way,
 * and leaves the loop behind.
 */
export interface RiverModel {
    /** The river's course from left to right, as x and y. The last point repeats to the end of the list. */
    readonly course: Float32Array;
    readonly pointCount: number;
    /** Its old courses, each as long a list as `course`, from the oldest to the newest. */
    readonly oldCourses: Float32Array;
    /** How many courses it has left behind since the start. The newest of the old ones is this one. */
    readonly coursesLeft: number;
    readonly years: number;
    /** How many times as fast as usual the years go by. */
    speed: number;
    /** Goes up whenever the course changes. */
    readonly version: number;
    /** Straightens the river, and forgets its past. */
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface RiverModelOptions {
    readonly random: Random;
    /** How long the valley is, where 1 is as long as it's deep. */
    readonly valleyLength: number;
    /** How wide the river is. */
    readonly riverWidth: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createRiverModel({ random, valleyLength, riverWidth }: RiverModelOptions): RiverModel {
    const spacing = riverWidth * 0.62;
    const course = new Float32Array(MAX_POINTS * 2);
    const scratch = new Float32Array(MAX_POINTS * 2);
    const pushes = new Float32Array(MAX_POINTS);
    const oldCourses = new Float32Array(MAX_POINTS * 2 * COURSE_COUNT);
    let pointCount = 0;
    let coursesLeft = 0;
    let years = 0;
    let speed = 1;
    let version = 0;
    let stepsWaiting = 0;
    let steps = 0;
    /** Makes each river's ground its own. */
    let sway = 0;
    startAgain();
    // Long enough for the valley to have a past
    while (steps < 1300) step();

    return {
        course,
        oldCourses,
        startAgain,
        get pointCount() {
            return pointCount;
        },
        get coursesLeft() {
            return coursesLeft;
        },
        get years() {
            return years;
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },
        get version() {
            return version;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            stepsWaiting = Math.min(4, stepsWaiting + (deltaMs / STEP_MS) * speed);
            while (stepsWaiting >= 1) {
                stepsWaiting--;
                step();
            }
        },
    };

    function startAgain(): void {
        // Nearly straight, with a few slight waves for the water to work on
        const phases = [random.between(0, 7), random.between(0, 7), random.between(0, 7)];
        sway = random.between(0, 7);
        const from = -OUTSIDE;
        pointCount = Math.min(MAX_POINTS, Math.floor((valleyLength + 2 * OUTSIDE) / spacing));
        for (let i = 0; i < pointCount; i++) {
            const x = from + i * spacing;
            course[i * 2] = x;
            course[i * 2 + 1] = 0.5 + 0.022 * Math.sin(x * 9 + phases[0]) + 0.014 * Math.sin(x * 17 + phases[1]) + 0.008 * Math.sin(x * 29 + phases[2]);
        }
        fillRest();
        for (let i = 0; i < COURSE_COUNT; i++) oldCourses.set(course, i * MAX_POINTS * 2);
        coursesLeft = 0;
        years = 0;
        steps = 0;
        version++;
    }

    function step(): void {
        steps++;
        years += YEARS_A_STEP;
        moveBanks();
        if (steps % 6 === 0) cutThroughNecks();
        spaceOut();
        fillRest();
        version++;
        if (steps % STEPS_A_COURSE !== 0) return;
        // The oldest is forgotten, and the rest each move back a place
        oldCourses.copyWithin(0, MAX_POINTS * 2);
        oldCourses.set(course, (COURSE_COUNT - 1) * MAX_POINTS * 2);
        coursesLeft++;
    }

    function moveBanks(): void {
        // How hard the water pushes at each point depends on the bends upstream of it, the nearest the most
        const keep = Math.exp(-spacing / (riverWidth * REACH));
        let upstream = 0;
        for (let i = 1; i < pointCount - 1; i++) {
            const ax = course[i * 2] - course[i * 2 - 2];
            const ay = course[i * 2 + 1] - course[i * 2 - 1];
            const bx = course[i * 2 + 2] - course[i * 2];
            const by = course[i * 2 + 3] - course[i * 2 + 1];
            // How far it turns here, near enough, for each width of the river. Even the tightest bend only pushes so hard
            const square = ax * ax + ay * ay;
            const bend = Math.max(-0.7, Math.min(0.7, ((ax * by - ay * bx) / (square * Math.sqrt(square))) * riverWidth));
            upstream = upstream * keep + bend * (1 - keep);
            pushes[i] = 2.5 * upstream - bend;
        }
        // Upstream, out of the picture, the river sways a little, which starts new bends
        course[1] = 0.5 + 0.03 * Math.sin(steps * 0.0061 + sway) + 0.02 * Math.sin(steps * 0.0142);
        for (let i = 1; i < pointCount - 1; i++) {
            const dx = course[i * 2 + 2] - course[i * 2 - 2];
            const dy = course[i * 2 + 3] - course[i * 2 - 1];
            const length = Math.sqrt(dx * dx + dy * dy) || 1;
            const x = course[i * 2];
            const y = course[i * 2 + 1];
            // It stays put well outside the picture, so that it always enters and leaves
            const isFree = Math.max(0, Math.min(1, Math.min(x + OUTSIDE, valleyLength + OUTSIDE - x) / (OUTSIDE * 0.8)));
            // Some ground is softer than the rest
            const softness = 1 + 0.45 * Math.sin(x * 11 + sway) * Math.sin(y * 13 + 2 * sway);
            const push = pushes[i] * riverWidth * STEP_SHARE * isFree * softness;
            scratch[i * 2] = x + (dy / length) * push;
            scratch[i * 2 + 1] = y - (dx / length) * push;
            // The valley's sides turn it back
            const over = Math.abs(y - 0.5) - VALLEY_HALF;
            if (over > 0) scratch[i * 2 + 1] -= Math.sign(y - 0.5) * over * 0.02;
        }
        for (let i = 1; i < pointCount - 1; i++) {
            course[i * 2] = scratch[i * 2];
            course[i * 2 + 1] = scratch[i * 2 + 1];
        }
    }

    function cutThroughNecks(): void {
        const near = riverWidth * 1.15;
        for (let i = 0; i < pointCount - MIN_LOOP; i++) {
            for (let j = pointCount - 1; j >= i + MIN_LOOP; j--) {
                const dx = course[j * 2] - course[i * 2];
                const dy = course[j * 2 + 1] - course[i * 2 + 1];
                const away = Math.sqrt(dx * dx + dy * dy);
                if (away > near) {
                    // The points between here and there are too far away as well, since they're evenly spaced
                    j -= Math.floor((away - near) / (spacing * 1.1));
                    continue;
                }
                course.copyWithin((i + 1) * 2, j * 2, pointCount * 2);
                pointCount -= j - i - 1;
                break;
            }
        }
    }

    /** Lays the points out again at even spaces along the same course, and smooths it very slightly. */
    function spaceOut(): void {
        let count = 1;
        let left = spacing;
        scratch[0] = course[0];
        scratch[1] = course[1];
        for (let i = 1; i < pointCount; i++) {
            let fromX = course[i * 2 - 2];
            let fromY = course[i * 2 - 1];
            const dx = course[i * 2] - fromX;
            const dy = course[i * 2 + 1] - fromY;
            let length = Math.sqrt(dx * dx + dy * dy);
            while (length >= left && count < MAX_POINTS - 1) {
                const part = left / length;
                fromX += (course[i * 2] - fromX) * part;
                fromY += (course[i * 2 + 1] - fromY) * part;
                scratch[count * 2] = fromX;
                scratch[count * 2 + 1] = fromY;
                count++;
                length -= left;
                left = spacing;
            }
            left -= length;
        }
        scratch[count * 2] = course[pointCount * 2 - 2];
        scratch[count * 2 + 1] = course[pointCount * 2 - 1];
        // The last stretch is short, unless the point before it is dropped
        if (left > spacing * 0.5 && count > 2) {
            scratch[count * 2 - 2] = scratch[count * 2];
            scratch[count * 2 - 1] = scratch[count * 2 + 1];
            count--;
        }
        pointCount = count + 1;
        course[0] = scratch[0];
        course[1] = scratch[1];
        for (let i = 1; i < pointCount - 1; i++) {
            course[i * 2] = scratch[i * 2] + SMOOTHING * (scratch[i * 2 - 2] + scratch[i * 2 + 2] - 2 * scratch[i * 2]);
            course[i * 2 + 1] = scratch[i * 2 + 1] + SMOOTHING * (scratch[i * 2 - 1] + scratch[i * 2 + 3] - 2 * scratch[i * 2 + 1]);
        }
        course[pointCount * 2 - 2] = scratch[pointCount * 2 - 2];
        course[pointCount * 2 - 1] = scratch[pointCount * 2 - 1];
    }

    function fillRest(): void {
        for (let i = pointCount; i < MAX_POINTS; i++) {
            course[i * 2] = course[pointCount * 2 - 2];
            course[i * 2 + 1] = course[pointCount * 2 - 1];
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const STEP_MS = 33;
/** So that a thousand years take about a minute. */
const YEARS_A_STEP = 0.55;
const STEPS_A_COURSE = 105;
/** How far the banks move in a step, for a push of 1, as a share of the river's width. */
const STEP_SHARE = 0.075;
/** How far downstream a bend's push reaches, in widths of the river. */
const REACH = 1.7;
const SMOOTHING = 0.02;
/** How far past each side of the picture the river goes on. */
const OUTSIDE = 0.3;
const VALLEY_HALF = 0.36;
/** The fewest points that make a loop, rather than just the river itself. */
const MIN_LOOP = 7;
