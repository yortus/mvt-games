import { Container, Graphics } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { THREAD_COUNT, type ThreadsModel } from '../models';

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

/** Draws every thread as a smooth line, with a dark edge that shows which one passes over where two cross. */
export function ThreadsView({ model, width, height }: ThreadsViewBindings): Container {
    const path = new Float32Array(2 * (MOST_LINES + 1));
    const threads = new Float32Array(MOST_LINES);
    const edges = new Float32Array(MOST_LINES);
    const lines = createLinesPicture({
        name: 'threads', lineCount: MOST_LINES, paths: { aPath: path }, facts: { aThread: threads, aIsEdge: edges },
        numbers: ['uProgress', 'uSteps'], pairs: ['uSize'], hasRoundEnds: true, place: PLACE,
    });
    lines.setPair('uSize', width, height);
    const cloth = new Graphics().rect(0, 0, width, height).fill(0x1b1a26);
    const view = new Container({ children: [cloth, lines.view] });
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            lines.showLines(laySteps());
            for (const name of ['aPath', 'aThread', 'aIsEdge']) lines.resend(name);
            lines.setNumber('uSteps', model.stepCount);
        }
        lines.setNumber('uProgress', model.progress);
        lines.apply();
    });
    return view;

    /** Lays each thread twice, as its edge and then as itself. Returns how many lines that took. */
    function laySteps(): number {
        const { stepCount, places } = model;
        let count = 0;
        for (let thread = 0; thread < THREAD_COUNT; thread++) {
            for (let isEdge = 1; isEdge >= 0; isEdge--) {
                const first = thread * (stepCount + 1);
                addPoint(0, places[first], thread, -1);
                for (let step = 0; step < stepCount; step++) {
                    const from = places[first + step];
                    const to = places[first + step + 1];
                    const pieces = from === to ? 1 : PIECES;
                    for (let i = 1; i <= pieces; i++) {
                        const t = i / pieces;
                        addPoint(step + t, from + (to - from) * t * t * (3 - 2 * t), thread, isEdge);
                    }
                }
            }
        }
        return count;

        /** Adds a line from the last point to this one. The line before a thread's first point has -1 for `isEdge`, which hides it. */
        function addPoint(x: number, y: number, thread: number, isEdge: number): void {
            if (count >= MOST_LINES) return;
            path[2 * count + 2] = x;
            path[2 * count + 3] = y;
            threads[count] = thread;
            edges[count] = isEdge;
            count++;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many straight lines each crossing is drawn with. */
const PIECES = 9;
const MOST_LINES = 24_000;

const PLACE = `
vec3 rainbow(float t) {
    vec3 colour = 0.5 + 0.5 * cos(6.28318 * (0.86 * t + vec3(0.0, 0.67, 0.36)));
    return mix(colour, vec3(1.0, 0.93, 0.84), 0.22);
}

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float gap = (uSize.y - 56.0) / ${THREAD_COUNT}.0;
    vec2 scale = vec2((uSize.x - 48.0) / uSteps, gap);
    vec2 origin = vec2(24.0, 28.0 + 0.5 * gap);
    // A line that the sort hasn't come to yet is left out, and one that it's part way along is cut short
    float share = clamp((uProgress - aPathFrom.x) / max(aPathTo.x - aPathFrom.x, 0.0001), 0.0, 1.0);
    vec2 last = mix(aPathFrom, aPathTo, share);
    from = origin + aPathFrom * scale;
    to = origin + last * scale;
    bool isHidden = aIsEdge < -0.5 || share <= 0.0;
    width = isHidden ? 0.0 : aIsEdge > 0.5 ? gap * 0.92 : gap * 0.56;
    if (isHidden) from = to = vec2(-100.0);
    colour = aIsEdge > 0.5 ? vec4(0.105, 0.10, 0.15, 1.0) : vec4(rainbow(aThread / ${THREAD_COUNT}.0), 1.0);
}
`;
