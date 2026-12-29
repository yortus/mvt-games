import { Container, Graphics, Text } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { HAND_THREAD_COUNT, type ThreadsModel, WAYS_TO_SORT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ThreadsViewBindings {
    /** A fixed value. The view reads nearly all of it. */
    readonly model: ThreadsModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws every thread as a smooth line, with a dark edge that shows which one
 * passes over where two cross. The visitor's own threads run on to the right,
 * where each has an end to drag, beside a row of colours to match. A thread
 * that's in its right place is joined to its colour.
 */
export function ThreadsView({ model, width, height }: ThreadsViewBindings): Container {
    const path = new Float32Array(2 * (MOST_LINES + 1));
    const threads = new Float32Array(MOST_LINES);
    const parts = new Float32Array(MOST_LINES);
    const lines = createLinesPicture({
        name: 'threads', lineCount: MOST_LINES, paths: { aPath: path }, facts: { aThread: threads, aPart: parts },
        numbers: ['uProgress', 'uSteps', 'uCount'], pairs: ['uSize', 'uMargins'], hasRoundEnds: true, place: PLACE,
    });
    lines.setPair('uSize', width, height);
    const cloth = new Graphics().rect(0, 0, width, height).fill(0x1b1a26);
    const caption = new Text({
        text: '', x: MARGIN, y: height - HAND_MARGIN_Y + 10, resolution: 2,
        style: { fontFamily: 'system-ui, sans-serif', fontSize: 19, lineHeight: 25, fill: 0xe9e2d6 },
    });
    const view = new Container({ children: [cloth, lines.view, caption] });
    view.cursor = 'grab';
    listenToPointer({
        target: view,
        onPressed: (_x, y) => {
            if (model.isByHand) model.holdThreadAt(findPlace(y));
            else model.sortByHand();
        },
        onMoved: (_x, y) => model.moveThreadTo(findPlace(y)),
        onReleased: model.releaseThread,
        onCancelled: model.releaseThread,
    });

    /** Where each of the visitor's threads ends, which catches up with its place. */
    const ends = new Float32Array(HAND_THREAD_COUNT);
    let areEndsMoving = false;
    moveEnds(1);
    let count = 0;
    let drawnVersion = -1;
    setUpdate(view, (deltaMs) => {
        if (model.isByHand) moveEnds(1 - Math.exp(-deltaMs / END_MS));
    });
    setRefresh(view, () => {
        const { version, isByHand, stepCount, threadCount } = model;
        if (version !== drawnVersion || (isByHand && (areEndsMoving || model.heldThread !== undefined))) {
            const isSmall = threadCount === HAND_THREAD_COUNT;
            const columns = isByHand ? Math.max(LEAST_COLUMNS, stepCount + 3) : stepCount;
            layThreads(columns, isSmall);
            lines.showLines(count);
            lines.resend('aPath');
            lines.resend('aThread');
            lines.resend('aPart');
            lines.setNumber('uSteps', columns);
            lines.setNumber('uCount', threadCount);
            lines.setPair('uMargins', isSmall ? HAND_MARGIN_X : MARGIN, isSmall ? HAND_MARGIN_Y : MARGIN_Y);
        }
        if (version !== drawnVersion) {
            drawnVersion = version;
            caption.text = describeSwaps(model);
        }
        lines.setNumber('uProgress', isByHand ? 1e6 : model.progress);
        lines.apply();
    });
    return view;

    /** Returns the place that's level with a point in the picture, as a fraction. */
    function findPlace(y: number): number {
        const bottom = model.threadCount === HAND_THREAD_COUNT ? HAND_MARGIN_Y : MARGIN_Y;
        return ((y - MARGIN_Y) / (height - MARGIN_Y - bottom)) * model.threadCount - 0.5;
    }

    /** Moves the ends part of the way to their places. The one that's held is wherever the visitor has it. */
    function moveEnds(share: number): void {
        areEndsMoving = false;
        if (!model.isByHand) return;
        const { places, stepCount, heldThread } = model;
        for (let thread = 0; thread < HAND_THREAD_COUNT; thread++) {
            const place = places[thread * (stepCount + 1) + stepCount];
            if (thread === heldThread) {
                ends[thread] = model.heldPlace;
                continue;
            }
            const left = place - ends[thread];
            if (left === 0) continue;
            ends[thread] = Math.abs(left) < 0.01 ? place : ends[thread] + left * share;
            areEndsMoving = true;
        }
    }

    /** Lays each thread twice, as its edge and then as itself. */
    function layThreads(columns: number, isSmall: boolean): void {
        const { stepCount, places, threadCount, isByHand } = model;
        count = 0;
        // The one that's held goes on top
        const top = model.heldThread ?? threadCount - 1;
        for (let i = 1; i <= threadCount; i++) {
            const thread = (top + i) % threadCount;
            for (let part = EDGE; part <= THREAD; part++) {
                const first = thread * (stepCount + 1);
                addPoint(0, places[first], thread, HIDDEN);
                for (let step = 0; step < stepCount; step++) addCrossing(step, step + 1, places[first + step], places[first + step + 1], thread, part);
                if (isByHand) addCrossing(stepCount, columns, places[first + stepCount], ends[thread], thread, part);
            }
            if (isByHand) {
                addPoint(columns, ends[thread], thread, HIDDEN);
                addPoint(columns, ends[thread], thread, END);
                if (ends[thread] === thread && model.heldThread !== thread) addPoint(columns, ends[thread], thread, JOIN);
            }
        }
        if (!isSmall) return;
        for (let thread = 0; thread < threadCount; thread++) {
            addPoint(0, thread, thread, HIDDEN);
            addPoint(1, thread, thread, SWATCH);
        }
    }

    function addCrossing(fromX: number, toX: number, from: number, to: number, thread: number, part: number): void {
        const pieces = from === to ? 1 : PIECES;
        for (let i = 1; i <= pieces; i++) {
            const t = i / pieces;
            addPoint(fromX + (toX - fromX) * t, from + (to - from) * t * t * (3 - 2 * t), thread, part);
        }
    }

    /** Adds a line from the last point to this one. */
    function addPoint(x: number, y: number, thread: number, part: number): void {
        if (count >= MOST_LINES) return;
        path[2 * count + 2] = x;
        path[2 * count + 3] = y;
        threads[count] = thread;
        parts[count] = part;
        count++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many straight lines each crossing is drawn with. */
const PIECES = 9;
const MOST_LINES = 24_000;

/** What a line is part of. A hidden one only moves on to where the next starts. */
const HIDDEN = -1;
const EDGE = 0;
const THREAD = 1;
/** The end of one of the visitor's threads, and the colour that belongs beside it. */
const END = 2;
const SWATCH = 3;
/** Joins a thread that's in its right place to its colour. */
const JOIN = 4;

/** The space to the left and right of the threads, and above and below them. */
const MARGIN = 24;
const MARGIN_Y = 28;
/** The space to the right of the visitor's threads, for the colours to match, and the space below them, for the caption. */
const HAND_MARGIN_X = 76;
const HAND_MARGIN_Y = 74;
/** How many steps wide the visitor's cloth is, until they need more. */
const LEAST_COLUMNS = 14;
/** How quickly an end catches up with its place. */
const END_MS = 90;

/** Returns what to say below the visitor's threads. */
function describeSwaps(model: ThreadsModel): string {
    const { isByHand, isHandSorted, threadCount, handSwapCount, fewestSwaps, waySwapCounts, wayIndex } = model;
    if (threadCount !== HAND_THREAD_COUNT) return '';
    if (isByHand && isHandSorted) {
        const ways = WAYS_TO_SORT.map(({ name }, i) => `${name} ${waySwapCounts[i]}`).join(', ');
        return `Sorted in ${countSwaps(handSwapCount)}. The fewest possible is ${fewestSwaps}.\n${ways}.`;
    }
    if (isByHand) {
        const swaps = handSwapCount === 0 ? '' : `${countSwaps(handSwapCount)} so far.`;
        return `Drag the ends up and down to match the colours.\n${swaps}`;
    }
    const { name } = WAYS_TO_SORT[wayIndex];
    return `${name}: ${countSwaps(waySwapCounts[wayIndex])}.${isHandSorted ? `\nYou: ${countSwaps(handSwapCount)}.` : ''}`;
}

function countSwaps(count: number): string {
    return `${count} ${count === 1 ? 'swap' : 'swaps'}`;
}

const PLACE = `
vec3 rainbow(float t) {
    vec3 colour = 0.5 + 0.5 * cos(6.28318 * (0.86 * t + vec3(0.0, 0.67, 0.36)));
    return mix(colour, vec3(1.0, 0.93, 0.84), 0.22);
}

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float gap = (uSize.y - ${MARGIN_Y}.0 - uMargins.y) / uCount;
    vec2 scale = vec2((uSize.x - ${MARGIN}.0 - uMargins.x) / uSteps, gap);
    vec2 origin = vec2(${MARGIN}.0, ${MARGIN_Y}.0 + 0.5 * gap);
    // A line that the sort hasn't come to yet is left out, and one that it's part way along is cut short
    float share = clamp((uProgress - aPathFrom.x) / max(aPathTo.x - aPathFrom.x, 0.0001), 0.0, 1.0);
    vec2 last = mix(aPathFrom, aPathTo, share);
    from = origin + aPathFrom * scale;
    to = origin + last * scale;
    // The same thread is thinner beside its gap when there are few of them
    float thick = min(gap, 22.0);
    bool isHidden = aPart < -0.5 || share <= 0.0;
    width = isHidden ? 0.0 : aPart < 0.5 ? thick * 0.92 : aPart < 1.5 ? thick * 0.56 : aPart < 3.5 ? thick * 0.8 : thick * 0.56;
    if (aPart > 1.5) from = to;
    if (aPart > 2.5) {
        vec2 swatch = vec2(uSize.x - 38.0, origin.y + aPathTo.y * gap);
        if (aPart < 3.5) from = swatch;
        to = aPart < 3.5 ? swatch + vec2(18.0, 0.0) : swatch;
    }
    if (isHidden) from = to = vec2(-100.0);
    colour = abs(aPart) < 0.5 ? vec4(0.105, 0.10, 0.15, 1.0) : vec4(rainbow(aThread / uCount), 1.0);
}
`;
