import { createRandom, type Random } from '@mvtjs/game-kit/random';
import { createCanvasCycle, createStrokes, type Strokes } from '../../shared';
import { SEASONS } from '../data';
import { createValley, type Glimpse, type Valley } from './valley';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A landscape, painted from the largest brush to the smallest. Each brush
 * goes over the whole canvas, but the small ones only stop where the big ones
 * couldn't show what's there. The canvas is 1.5 wide and 1 high.
 */
export interface LandscapeModel {
    readonly strokes: Strokes;
    /** How many are painted so far. A fraction is part of a stroke. */
    readonly shownCount: number;
    /** Changes whenever the strokes do. */
    readonly version: number;
    /** How much of the paint is still there, from 0 to 1. */
    readonly strength: number;
    /** Which of the seasons it is. */
    seasonIndex: number;
    /** Wipes the canvas, and paints another valley. */
    readonly startNew: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LandscapeModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createLandscapeModel({ random }: LandscapeModelOptions): LandscapeModel {
    const strokes = createStrokes(STROKE_COUNT);
    let seasonIndex = 1;
    let version = 0;
    let seed = random.nextIndex(1e9);
    /** What the painter sees at a place, and which way the colour changes there. They're kept, so that thousands of looks allocate nothing. */
    const here: Glimpse = { red: 0, green: 0, blue: 0, angle: 0, looseness: 0 };
    const there: Glimpse = { red: 0, green: 0, blue: 0, angle: 0, looseness: 0 };
    let slopeX = 0;
    let slopeY = 0;
    let planRandom: Random = random;
    let valley: Valley;
    /** How many of the strokes are chosen so far. */
    let plannedCount = 0;
    /** Whether the visitor chose the season, or the painter did. */
    let isSeasonChosen = false;
    const cycle = createCanvasCycle({
        paintSeconds: 75, restSeconds: 30, startProgress: 0.45,
        onBlank: () => {
            seed = random.nextIndex(1e9);
            if (!isSeasonChosen) seasonIndex = (seasonIndex + 1) % SEASONS.length;
            plan();
        },
    });
    plan();

    return {
        strokes,
        get shownCount() {
            return findShownCount(cycle.progress);
        },
        get version() {
            return version;
        },
        get strength() {
            return cycle.strength;
        },
        get seasonIndex() {
            return seasonIndex;
        },
        set seasonIndex(value) {
            seasonIndex = value;
            isSeasonChosen = true;
            plan();
        },
        startNew: cycle.startNew,

        update(deltaMs) {
            cycle.update(deltaMs);
            planAhead();
        },
    };

    /** Starts a valley, with as many strokes chosen as are shown. The same seed is the same valley, so only the paints differ from one season to the next. */
    function plan(): void {
        planRandom = createRandom({ seed });
        valley = createValley({ season: SEASONS[seasonIndex], random: planRandom });
        plannedCount = 0;
        planAhead();
    }

    /** Chooses the next strokes, a batch at a time and only as they're needed, since choosing them all at once would hold up a frame. */
    function planAhead(): void {
        const wanted = Math.min(STROKE_COUNT, findShownCount(cycle.progress) + BATCH_COUNT / 2);
        if (plannedCount >= wanted) return;
        while (plannedCount < wanted) {
            for (let end = Math.min(STROKE_COUNT, plannedCount + BATCH_COUNT); plannedCount < end; plannedCount++) planStroke(plannedCount);
        }
        version++;
    }

    function planStroke(i: number): void {
        const { width, long, pickiness } = findBrush(i);
        let x = 0;
        let y = 0;
        let contrast = -1;
        let edgeAngle = 0;
        // A small brush looks at a few places, and takes the one with the most to add
        for (let look = 0; look < pickiness; look++) {
            const [tryX, tryY] = [planRandom.between(-0.01, 1.51), planRandom.between(-0.01, 1.01)];
            const found = measureContrast(tryX, tryY, width);
            if (found <= contrast) continue;
            x = tryX;
            y = tryY;
            contrast = found;
            edgeAngle = Math.atan2(slopeY, slopeX) + Math.PI / 2;
        }
        valley.look(x, y, here);
        // Where two things meet, the brush goes along the line between them
        const isEdge = contrast > 0.16;
        const angle = (isEdge ? edgeAngle : here.angle) + planRandom.between(-1, 1) * here.looseness * (isEdge ? 0.25 : 1);
        const reach = 0.5 * width * long * planRandom.between(0.75, 1.25) * (isEdge ? 0.75 : 1);
        const [alongX, alongY] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
        const bend = planRandom.between(-0.30, 0.30) * here.looseness;
        strokes.starts.set([x - alongX, y - alongY], i * 2);
        strokes.bends.set([x - alongY * bend, y + alongX * bend], i * 2);
        strokes.ends.set([x + alongX, y + alongY], i * 2);
        strokes.widths[i] = width * planRandom.between(0.8, 1.2);
        const shade = planRandom.between(0.94, 1.06);
        const warmth = planRandom.between(-0.018, 0.018);
        strokes.colours.set([clampShare(here.red * shade + warmth), clampShare(here.green * shade), clampShare(here.blue * shade - warmth)], i * 3);
    }

    /** Finds how much the colour changes across a brush's width, and which way it changes most. */
    function measureContrast(x: number, y: number, width: number): number {
        const reach = 0.5 * width;
        valley.look(x - reach, y, there);
        const left = there.red + there.green + there.blue;
        const leftRed = there.red;
        valley.look(x + reach, y, there);
        slopeX = there.red + there.green + there.blue - left;
        const redX = there.red - leftRed;
        valley.look(x, y - reach, there);
        const top = there.red + there.green + there.blue;
        const topRed = there.red;
        valley.look(x, y + reach, there);
        slopeY = there.red + there.green + there.blue - top;
        const redY = there.red - topRed;
        return Math.abs(slopeX) + Math.abs(slopeY) + 0.5 * (Math.abs(redX) + Math.abs(redY));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The brushes, from the largest: how wide each is, how many times its width a stroke runs, and how many strokes it makes. */
const BRUSHES = [
    { width: 0.150, long: 3.6, count: 210, pickiness: 1 },
    { width: 0.066, long: 3.8, count: 850, pickiness: 1 },
    { width: 0.030, long: 3.8, count: 2100, pickiness: 2 },
    { width: 0.0135, long: 3.6, count: 3300, pickiness: 4 },
] as const;

export const STROKE_COUNT = BRUSHES.reduce((sum, { count }) => sum + count, 0);

/** Each brush takes as long as the others, though the small ones make many more strokes. */
function findShownCount(progress: number): number {
    const turn = progress * BRUSHES.length;
    let shown = 0;
    for (let i = 0; i < BRUSHES.length; i++) shown += BRUSHES[i].count * clampShare(turn - i);
    return shown;
}

/** How many strokes are chosen at a time. */
const BATCH_COUNT = 160;

function findBrush(stroke: number): typeof BRUSHES[number] {
    let last = 0;
    for (const brush of BRUSHES) {
        last += brush.count;
        if (stroke < last) return brush;
    }
    return BRUSHES[BRUSHES.length - 1];
}

function clampShare(value: number): number {
    return Math.max(0, Math.min(1, value));
}
