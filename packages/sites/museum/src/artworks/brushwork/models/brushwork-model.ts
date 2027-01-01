import type { Random } from '@mvtjs/game-kit/random';
import { createCanvasCycle, createStrokes, type Strokes } from '../../shared';
import { BRUSHWORK_PALETTES } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many strokes a painting has, and how many of the visitor's own it can hold. The canvas is 1 wide, and this high. */
export const STROKE_COUNT = 3600;
export const VISITOR_STROKE_COUNT = 300;
export const CANVAS_HEIGHT = 700 / 620;

/**
 * A painting of a current that can't be seen. Every stroke starts somewhere
 * on the canvas, and follows the current for a little way. Its colour
 * depends on which part of the current it's in.
 */
export interface BrushworkModel {
    readonly strokes: Strokes;
    /** How many are painted so far. A fraction is part of a stroke. */
    readonly shownCount: number;
    /** The visitor's own strokes, which lie on top. */
    readonly visitorStrokes: Strokes;
    readonly visitorCount: number;
    /** Changes whenever the strokes do, and whenever the visitor's do. */
    readonly version: number;
    readonly visitorVersion: number;
    /** How much of the paint is still there, from 0 to 1. */
    readonly strength: number;
    /** Which of the palettes it's painted with. */
    paletteIndex: number;
    /** How wide the strokes are, where 1 is as usual. */
    brushSize: number;
    readonly startNew: () => void;
    /** Paints a stroke from one place to another. */
    readonly paint: (fromX: number, fromY: number, toX: number, toY: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BrushworkModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBrushworkModel({ random }: BrushworkModelOptions): BrushworkModel {
    const strokes = createStrokes(STROKE_COUNT);
    const visitorStrokes = createStrokes(VISITOR_STROKE_COUNT);
    /** Where each stroke's colour lies in the palette, from 0 to 1, and how light it is. */
    const tones = new Float32Array(STROKE_COUNT);
    const shades = new Float32Array(STROKE_COUNT);
    const whirls: Whirl[] = [];
    let paletteIndex = random.nextIndex(BRUSHWORK_PALETTES.length);
    let brushSize = 1;
    let version = 0;
    /** How many of the strokes are chosen so far. */
    let plannedCount = 0;
    let visitorCount = 0;
    let visitorVersion = 0;
    let slopeX = 0;
    let slopeY = 0;
    const cycle = createCanvasCycle({ paintSeconds: 48, restSeconds: 22, onBlank: plan });
    plan();

    return {
        strokes,
        get shownCount() {
            return findShownCount();
        },
        visitorStrokes,
        get visitorCount() {
            return visitorCount;
        },
        get version() {
            return version;
        },
        get visitorVersion() {
            return visitorVersion;
        },
        get strength() {
            return cycle.strength;
        },
        get paletteIndex() {
            return paletteIndex;
        },
        set paletteIndex(value) {
            paletteIndex = value;
            for (let i = 0; i < plannedCount; i++) mixColour(i);
            version++;
        },
        get brushSize() {
            return brushSize;
        },
        set brushSize(value) {
            brushSize = value;
        },
        startNew: cycle.startNew,

        paint(fromX, fromY, toX, toY) {
            // Once the visitor has used up the paint, their oldest strokes make way, a few at a time
            if (visitorCount === VISITOR_STROKE_COUNT) dropOldest(visitorStrokes, SPARE_COUNT);
            if (visitorCount === VISITOR_STROKE_COUNT) visitorCount -= SPARE_COUNT;
            const i = visitorCount++;
            const width = random.between(0.040, 0.055);
            const reach = Math.hypot(toX - fromX, toY - fromY) || 1;
            // It starts a little before the last one ended, and runs on a little, so that a drag is one long stroke
            const [spareX, spareY] = [(toX - fromX) / reach * width * 0.8, (toY - fromY) / reach * width * 0.8];
            visitorStrokes.starts.set([fromX - spareX, fromY - spareY], i * 2);
            visitorStrokes.bends.set([(fromX + toX) / 2, (fromY + toY) / 2], i * 2);
            visitorStrokes.ends.set([toX + spareX, toY + spareY], i * 2);
            visitorStrokes.widths[i] = width;
            const { colours } = BRUSHWORK_PALETTES[paletteIndex];
            // The colour changes slowly, as if the brush went back to the palette now and then
            mixInto(visitorStrokes.colours, i, colours[Math.floor(visitorVersion / 26) % colours.length], colours[(Math.floor(visitorVersion / 26) + 1) % colours.length], random.between(0, 0.35), 1);
            visitorVersion++;
        },

        update(deltaMs) {
            cycle.update(deltaMs);
            planAhead();
        },
    };

    /** Chooses a new current, and every stroke along it. */
    function plan(): void {
        visitorCount = 0;
        whirls.length = 0;
        for (let i = 0; i < WHIRL_COUNT; i++) {
            whirls.push({ x: random.between(-0.05, 1.05), y: random.between(-0.05, CANVAS_HEIGHT + 0.05), size: random.between(0.16, 0.42), turn: random.between(0.5, 1.1) * (random.next() < 0.5 ? -1 : 1) });
        }
        const lean = random.between(-0.5, 0.5);
        slopeX = Math.sin(lean) * 0.55;
        slopeY = Math.cos(lean) * 0.55;
        plannedCount = 0;
        planAhead();
    }

    /** Chooses the next strokes, a batch at a time and only as they're needed, since choosing them all at once would hold up a frame. */
    function planAhead(): void {
        const wanted = Math.min(STROKE_COUNT, findShownCount() + BATCH_COUNT / 2);
        if (plannedCount >= wanted) return;
        while (plannedCount < wanted) {
            for (let end = Math.min(STROKE_COUNT, plannedCount + BATCH_COUNT); plannedCount < end; plannedCount++) {
                planStroke(plannedCount);
                mixColour(plannedCount);
            }
        }
        version++;
    }

    function findShownCount(): number {
        // The broad strokes at the start take longer than the fine ones on top
        return STROKE_COUNT * cycle.progress ** 1.35;
    }

    function planStroke(i: number): void {
        const share = i / STROKE_COUNT;
        const width = share < 0.14 ? random.between(0.075, 0.110) : share < 0.5 ? random.between(0.030, 0.048) : random.between(0.013, 0.026);
        let x = random.between(-0.04, 1.04);
        let y = random.between(-0.04, CANVAS_HEIGHT + 0.04);
        const tone = 0.5 + 0.5 * Math.sin(5.2 * findStream(x, y));
        const step = (width * random.between(4, 6.5)) / STEPS;
        strokes.starts.set([x, y], i * 2);
        const middle = [x, y];
        for (let each = 0; each < STEPS; each++) {
            // The current runs along the lines where the stream's value stays the same
            const alongX = findStream(x, y + 0.002) - findStream(x, y - 0.002);
            const alongY = findStream(x - 0.002, y) - findStream(x + 0.002, y);
            const size = Math.hypot(alongX, alongY) || 1;
            x += (alongX / size) * step;
            y += (alongY / size) * step;
            if (each === STEPS / 2 - 1) middle.splice(0, 2, x, y);
        }
        const [startX, startY] = [strokes.starts[i * 2], strokes.starts[i * 2 + 1]];
        // A stroke only leans toward its bend, so the bend is further out than the place it should pass through
        strokes.bends.set([2 * middle[0] - (startX + x) / 2, 2 * middle[1] - (startY + y) / 2], i * 2);
        strokes.ends.set([x, y], i * 2);
        strokes.widths[i] = width;
        tones[i] = Math.max(0, Math.min(1, tone + random.between(-0.13, 0.13)));
        shades[i] = random.between(0.86, 1.12);
    }

    function findStream(x: number, y: number): number {
        let sum = slopeX * x + slopeY * y + 0.05 * Math.sin(7 * x + 3 * y) * Math.sin(5 * y - 2 * x);
        for (let i = 0; i < whirls.length; i++) {
            const whirl = whirls[i];
            const [awayX, awayY] = [x - whirl.x, y - whirl.y];
            sum += whirl.turn * whirl.size * Math.exp(-(awayX * awayX + awayY * awayY) / (whirl.size * whirl.size));
        }
        return sum;
    }

    function mixColour(i: number): void {
        const { colours } = BRUSHWORK_PALETTES[paletteIndex];
        const at = tones[i] * (colours.length - 1);
        const from = Math.min(colours.length - 2, Math.floor(at));
        // Mostly one paint or the other, since a brush seldom mixes them well
        const part = at - from;
        mixInto(strokes.colours, i, colours[from], colours[from + 1], part * part * (3 - 2 * part), shades[i]);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A place that the current goes round. */
interface Whirl {
    readonly x: number;
    readonly y: number;
    readonly size: number;
    /** How strongly it turns, and which way. */
    readonly turn: number;
}

const WHIRL_COUNT = 6;
/** How many strokes are chosen at a time. */
const BATCH_COUNT = 120;
const STEPS = 8;
/** How many of the visitor's oldest strokes make way at once. */
const SPARE_COUNT = 30;

function mixInto(colours: Float32Array, i: number, from: number, to: number, part: number, shade: number): void {
    for (let each = 0; each < 3; each++) {
        const shift = 16 - 8 * each;
        const [a, b] = [(from >> shift) & 255, (to >> shift) & 255];
        colours[i * 3 + each] = Math.min(1, ((a + (b - a) * part) / 255) * shade);
    }
}

function dropOldest({ starts, bends, ends, widths, colours }: Strokes, count: number): void {
    starts.copyWithin(0, count * 2);
    bends.copyWithin(0, count * 2);
    ends.copyWithin(0, count * 2);
    widths.copyWithin(0, count);
    colours.copyWithin(0, count * 3);
}
