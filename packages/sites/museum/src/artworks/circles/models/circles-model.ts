import type { Random } from '@mvtjs/game-kit/random';
import { CAT_OUTLINE, STAR_OUTLINE, WHALE_OUTLINE } from './outlines';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type Drawing = 'star' | 'cat' | 'whale' | 'yours';
export const DRAWINGS: readonly Drawing[] = ['star', 'cat', 'whale', 'yours'];
export const MAX_CIRCLES = 60;
/** How many short lines the curve that they draw is made of. */
export const CURVE_POINTS = 480;

/**
 * Circles that each carry the next one round. The first turns once in each
 * round of the drawing, the second once the other way, the third twice, the
 * fourth twice the other way, and so on. Their sizes, and where they start,
 * decide what the last one draws. Places are measured from the middle of the
 * paper, whose edges are 1 away.
 */
export interface CirclesModel {
    /** The drawing they're making. `'yours'` is the visitor's last sketch, or a scribble if there hasn't been one. */
    drawing: Drawing;
    /** How many circles there are, a whole number from 1 to `MAX_CIRCLES`. */
    circleCount: number;
    /** The middle of each circle in turn, and then the point that draws, as x and y. There are `circleCount + 1` that mean anything. */
    readonly joints: Float32Array;
    /** How big each circle is. */
    readonly radii: Float32Array;
    /** Everything that these circles draw in one round, as x and y. It has one point more than `CURVE_POINTS`, and the last is the first again. */
    readonly curve: Float32Array;
    /** Changes whenever `curve` does. */
    readonly version: number;
    /** How far through the round they are, from 0 to 1. */
    readonly roundPart: number;
    /** What the visitor has sketched so far, as x and y one after another, while they're still drawing. */
    readonly sketch: readonly number[];
    readonly startSketch: (x: number, y: number) => void;
    readonly continueSketch: (x: number, y: number) => void;
    /** Teaches the circles the sketch, unless it's too small to be one. */
    readonly finishSketch: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CirclesModelOptions {
    readonly random: Random;
    readonly drawing?: Drawing;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCirclesModel({ random, drawing: startDrawing = DRAWINGS[random.nextIndex(3)] }: CirclesModelOptions): CirclesModel {
    const joints = new Float32Array((MAX_CIRCLES + 1) * 2);
    const radii = new Float32Array(MAX_CIRCLES);
    const curve = new Float32Array((CURVE_POINTS + 1) * 2);
    // Each term of the sum is a number for the whole drawing's middle, or a circle. A circle's two numbers are where it starts
    const outlines: Record<Drawing, Float64Array> = {
        star: findTerms(STAR_OUTLINE, false),
        cat: findTerms(CAT_OUTLINE, true),
        whale: findTerms(WHALE_OUTLINE, true),
        yours: findTerms(createScribble(random), true),
    };
    let drawing = startDrawing;
    let target = outlines[drawing];
    const terms = Float64Array.from(target);
    let changeMs = 0;
    let circleCount = 24;
    let roundPart = 0;
    let version = 0;
    let isSketching = false;
    const sketch: number[] = [];
    traceCurve();
    placeCircles();

    return {
        joints,
        radii,
        curve,
        sketch,
        get drawing() {
            return drawing;
        },
        set drawing(value) {
            drawing = value;
            changeTo(outlines[value]);
        },
        get circleCount() {
            return circleCount;
        },
        set circleCount(value) {
            const next = Math.round(Math.max(1, Math.min(MAX_CIRCLES, value)));
            if (next === circleCount) return;
            circleCount = next;
            traceCurve();
            placeCircles();
        },
        get version() {
            return version;
        },
        get roundPart() {
            return roundPart;
        },

        startSketch(x, y) {
            isSketching = true;
            sketch.length = 0;
            sketch.push(x, y);
        },

        continueSketch(x, y) {
            if (!isSketching || Math.hypot(x - sketch[sketch.length - 2], y - sketch[sketch.length - 1]) < SKETCH_STEP) return;
            sketch.push(x, y);
        },

        finishSketch() {
            isSketching = false;
            if (measureLength(sketch) > SHORTEST_SKETCH) {
                outlines.yours = findTerms(sketch, false);
                drawing = 'yours';
                changeTo(outlines.yours);
                roundPart = 0;
            }
            sketch.length = 0;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            roundPart = (roundPart + deltaMs / ROUND_MS) % 1;
            if (changeMs > 0) {
                // Each circle grows or shrinks to its new size, so one drawing turns into the next
                const share = Math.min(1, (3 * deltaMs) / changeMs);
                changeMs = Math.max(0, changeMs - deltaMs);
                for (let i = 0; i < terms.length; i++) terms[i] = changeMs === 0 ? target[i] : terms[i] + (target[i] - terms[i]) * share;
                traceCurve();
            }
            placeCircles();
        },
    };

    function changeTo(next: Float64Array): void {
        target = next;
        changeMs = CHANGE_MS;
    }

    function traceCurve(): void {
        version++;
        for (let i = 0; i <= CURVE_POINTS; i++) {
            let x = terms[0];
            let y = terms[1];
            for (let circle = 0; circle < circleCount; circle++) {
                const angle = findSpeed(circle) * (i / CURVE_POINTS) * 2 * Math.PI;
                const cos = Math.cos(angle);
                const sin = Math.sin(angle);
                const term = (circle + 1) * 2;
                x += terms[term] * cos - terms[term + 1] * sin;
                y += terms[term] * sin + terms[term + 1] * cos;
            }
            curve[i * 2] = x;
            curve[i * 2 + 1] = y;
        }
    }

    function placeCircles(): void {
        let x = terms[0];
        let y = terms[1];
        joints[0] = x;
        joints[1] = y;
        for (let circle = 0; circle < circleCount; circle++) {
            const angle = findSpeed(circle) * roundPart * 2 * Math.PI;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const term = (circle + 1) * 2;
            x += terms[term] * cos - terms[term + 1] * sin;
            y += terms[term] * sin + terms[term + 1] * cos;
            radii[circle] = Math.sqrt(terms[term] ** 2 + terms[term + 1] ** 2);
            joints[circle * 2 + 2] = x;
            joints[circle * 2 + 3] = y;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const ROUND_MS = 14_000;
const CHANGE_MS = 1600;
/** How far the pointer must move to add a point to a sketch, and how long a sketch must be to count as one. */
const SKETCH_STEP = 0.012;
const SHORTEST_SKETCH = 0.5;
/** How many evenly spaced points of an outline the circles are worked out from. */
const SAMPLE_COUNT = 512;

/** Returns how many times a circle turns in each round, where a negative number is the other way. */
function findSpeed(circle: number): number {
    return circle % 2 === 0 ? circle / 2 + 1 : -(circle + 1) / 2;
}

/** Works out the circles that draw an outline: the middle of it, and then each circle's start, as x and y. `isSmooth` rounds its corners first. */
function findTerms(outline: readonly number[], isSmooth: boolean): Float64Array {
    const samples = spaceEvenly(isSmooth ? roundCorners(outline) : outline);
    const terms = new Float64Array((MAX_CIRCLES + 1) * 2);
    for (let term = 0; term <= MAX_CIRCLES; term++) {
        const speed = term === 0 ? 0 : findSpeed(term - 1);
        let x = 0;
        let y = 0;
        for (let i = 0; i < SAMPLE_COUNT; i++) {
            const angle = -speed * (i / SAMPLE_COUNT) * 2 * Math.PI;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            x += samples[i * 2] * cos - samples[i * 2 + 1] * sin;
            y += samples[i * 2] * sin + samples[i * 2 + 1] * cos;
        }
        terms[term * 2] = x / SAMPLE_COUNT;
        terms[term * 2 + 1] = y / SAMPLE_COUNT;
    }
    return terms;
}

/** Returns points a few to each side of an outline, on a smooth curve (a Catmull-Rom spline) that passes through all of its own. */
function roundCorners(outline: readonly number[]): number[] {
    const perSide = 8;
    const count = outline.length / 2;
    const points: number[] = [];
    const read = (i: number, axis: number): number => outline[((i + count) % count) * 2 + axis];
    for (let i = 0; i < count; i++) {
        for (let step = 0; step < perSide; step++) {
            const t = step / perSide;
            for (let axis = 0; axis < 2; axis++) {
                const [a, b, c, d] = [read(i - 1, axis), read(i, axis), read(i + 1, axis), read(i + 2, axis)];
                points.push(b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))));
            }
        }
    }
    return points;
}

/** Returns `SAMPLE_COUNT` points the same distance apart, all the way round an outline and back to its start. */
function spaceEvenly(outline: readonly number[]): Float64Array {
    const samples = new Float64Array(SAMPLE_COUNT * 2);
    const closed = [...outline, outline[0], outline[1]];
    const gap = measureLength(closed) / SAMPLE_COUNT;
    let sample = 0;
    let walked = 0;
    for (let at = 0; at + 3 < closed.length; at += 2) {
        const alongX = closed[at + 2] - closed[at];
        const alongY = closed[at + 3] - closed[at + 1];
        const length = Math.hypot(alongX, alongY);
        while (sample < SAMPLE_COUNT && sample * gap <= walked + length) {
            const part = length === 0 ? 0 : (sample * gap - walked) / length;
            samples[sample * 2] = closed[at] + alongX * part;
            samples[sample * 2 + 1] = closed[at + 1] + alongY * part;
            sample++;
        }
        walked += length;
    }
    return samples;
}

function measureLength(points: readonly number[]): number {
    let length = 0;
    for (let at = 0; at + 3 < points.length; at += 2) length += Math.hypot(points[at + 2] - points[at], points[at + 3] - points[at + 1]);
    return length;
}

/** Makes up a loop to draw until the visitor sketches one. */
function createScribble(random: Random): number[] {
    const first = random.between(0, 2 * Math.PI);
    return Array.from({ length: 14 }, (_, i) => {
        const angle = first + (i / 14) * 4 * Math.PI;
        const reach = random.between(0.3, 0.85);
        return [Math.cos(angle) * reach, Math.sin(angle) * reach];
    }).flat();
}
