import type { Random } from '@mvtjs/game-kit/random';
import { createCanvasCycle } from '../../shared';
import { ENAMELS } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most lines that a canvas can hold. */
export const LINE_COUNT = 13_000;

/**
 * A can of paint, swinging over a canvas with a hole in the bottom. It's a
 * pendulum that swings both ways at once, and slowly loses its swing. The
 * canvas is 1 high, and lengths are shares of that.
 */
export interface DripsModel {
    /** Where each line of paint starts and ends, as x and y one after another. A line that ends where it starts is a splash. */
    readonly starts: Float32Array;
    readonly ends: Float32Array;
    readonly widths: Float32Array;
    /** Which of the enamels each line is. */
    readonly paints: Float32Array;
    readonly lineCount: number;
    /** Changes as a new canvas starts. */
    readonly canvasCount: number;
    /** How much of the paint is still there, from 0 to 1. */
    readonly strength: number;
    /** Where the can is, what's in it, and whether it's pouring. */
    readonly canX: number;
    readonly canY: number;
    readonly canPaint: number;
    readonly isPouring: boolean;
    /** How large the hole is, where 1 is as usual. */
    holeSize: number;
    /** Takes the can to a place and pours, moves it, and lets it go. */
    readonly takeCan: (x: number, y: number) => void;
    readonly moveCan: (x: number, y: number) => void;
    readonly releaseCan: () => void;
    readonly startNew: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface DripsModelOptions {
    readonly random: Random;
    /** How wide the canvas is. */
    readonly width: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createDripsModel({ random, width }: DripsModelOptions): DripsModel {
    const starts = new Float32Array(LINE_COUNT * 2);
    const ends = new Float32Array(LINE_COUNT * 2);
    const widths = new Float32Array(LINE_COUNT);
    const paints = new Float32Array(LINE_COUNT);
    let lineCount = 0;
    let canvasCount = 0;
    let holeSize = 1;
    let swings: readonly Swing[] = [];
    /** How long the can has swung over this canvas, in seconds. */
    let swungSeconds = 0;
    const can = { x: 0, y: 0, speedX: 0, speedY: 0, thickness: 0, paint: 0 };
    /** Where the last line ended, and how far the can has gone since. */
    const last = { x: 0, y: 0 };
    let isBroken = true;
    let hand: { x: number; y: number } | undefined;
    const cycle = createCanvasCycle({ paintSeconds: SWING_SECONDS * ENAMELS.length, restSeconds: 26, startProgress: 0.42, onBlank: startCanvas });
    startCanvas();

    return {
        starts,
        ends,
        widths,
        paints,
        get lineCount() {
            return lineCount;
        },
        get canvasCount() {
            return canvasCount;
        },
        get strength() {
            return cycle.strength;
        },
        get canX() {
            return can.x;
        },
        get canY() {
            return can.y;
        },
        get canPaint() {
            return can.paint;
        },
        get isPouring() {
            return cycle.strength === 1 && (hand !== undefined || cycle.progress < 1);
        },
        get holeSize() {
            return holeSize;
        },
        set holeSize(value) {
            holeSize = value;
        },

        takeCan(x, y) {
            hand = { x, y };
            can.x = x;
            can.y = y;
            can.speedX = 0;
            can.speedY = 0;
            can.thickness = 0.3;
            // Each time it's taken, it's full of the next paint
            can.paint = (can.paint + 1) % ENAMELS.length;
            isBroken = true;
        },
        moveCan(x, y) {
            if (hand === undefined) return;
            hand.x = x;
            hand.y = y;
        },
        releaseCan() {
            hand = undefined;
            isBroken = true;
        },
        startNew: cycle.startNew,

        update(deltaMs) {
            if (hand !== undefined && cycle.strength === 1) {
                // The can hangs from the hand, so it lags a little behind it. Its own swing waits
                for (let left = Math.min(deltaMs, 100) / 1000; left > 1e-6; left -= STEP_SECONDS) followHand(hand, Math.min(left, STEP_SECONDS));
                return;
            }
            cycle.update(deltaMs);
            swing();
        },
    };

    function startCanvas(): void {
        lineCount = 0;
        canvasCount++;
        swungSeconds = 0;
        isBroken = true;
        const first = random.nextIndex(ENAMELS.length);
        swings = ENAMELS.map((_, i) => ({
            paint: (first + i) % ENAMELS.length,
            // Nearly the same time each way, so the path turns slowly from a line to a loop and back
            speedX: random.between(1.55, 2.05), speedY: random.between(1.55, 2.05) * (i % 2 === 0 ? 1 : 1.5),
            phaseX: random.between(0, 6.28), phaseY: random.between(0, 6.28),
            sizeX: width * random.between(0.40, 0.54), sizeY: random.between(0.38, 0.52),
            middleX: width * random.between(0.44, 0.56), middleY: random.between(0.44, 0.56),
        }));
        swing();
    }

    /** Swings the can as far as it's time for. */
    function swing(): void {
        const until = cycle.progress * SWING_SECONDS * swings.length;
        while (swungSeconds + STEP_SECONDS <= until) {
            swungSeconds += STEP_SECONDS;
            const at = Math.min(swings.length - 1, Math.floor(swungSeconds / SWING_SECONDS));
            const { paint, speedX, speedY, phaseX, phaseY, sizeX, sizeY, middleX, middleY } = swings[at];
            const seconds = swungSeconds - at * SWING_SECONDS;
            if (seconds < 1.5 * STEP_SECONDS) isBroken = true;
            const left = Math.exp(-seconds * 0.055);
            // The rope twists a little too, so no two loops are quite alike
            const twist = 0.035 * Math.sin(seconds * 3.7 + phaseY);
            const x = middleX + sizeX * left * Math.sin(speedX * seconds + phaseX) + twist * Math.sin(speedY * seconds);
            const y = middleY + sizeY * left * Math.sin(speedY * seconds + phaseY) + twist * Math.cos(speedX * seconds);
            can.paint = paint;
            if (isBroken) can.thickness = 0.3;
            pourTo(x, y, STEP_SECONDS);
        }
    }

    function followHand(to: { readonly x: number; readonly y: number }, seconds: number): void {
        can.speedX += ((to.x - can.x) * 260 - can.speedX * 24) * seconds;
        can.speedY += ((to.y - can.y) * 260 - can.speedY * 24) * seconds;
        pourTo(can.x + can.speedX * seconds, can.y + can.speedY * seconds, seconds);
    }

    /** Moves the can, and pours a line of paint beneath it. */
    function pourTo(x: number, y: number, seconds: number): void {
        const speed = isBroken ? 0 : Math.hypot(x - can.x, y - can.y) / seconds;
        can.x = x;
        can.y = y;
        // As much paint comes out each second, so a slow line is a thick one
        const wanted = 1 / (0.32 + speed * speed * 0.9);
        can.thickness += (wanted - can.thickness) * Math.min(1, seconds * 14);
        if (isBroken) {
            last.x = x;
            last.y = y;
            isBroken = false;
            return;
        }
        const moved = Math.hypot(x - last.x, y - last.y);
        if (moved < SPACE) return;
        const wobble = 1 + 0.22 * Math.sin(lineCount * 0.11) * Math.sin(lineCount * 0.037);
        addLine(last.x, last.y, x, y, holeSize * (0.0030 + 0.0098 * can.thickness) * wobble);
        // Now and then, drops fly on ahead of the line
        if (random.next() < 0.05 + 0.05 * Math.min(1.5, speed)) {
            const [alongX, alongY] = [(x - last.x) / moved, (y - last.y) / moved];
            const [ahead, aside] = [random.between(0, 0.05) * (0.4 + speed), random.between(-0.035, 0.035)];
            const [dropX, dropY] = [x + alongX * ahead - alongY * aside, y + alongY * ahead + alongX * aside];
            addLine(dropX, dropY, dropX, dropY, holeSize * 0.0022 / Math.max(0.16, random.next()));
        }
        last.x = x;
        last.y = y;
    }

    function addLine(fromX: number, fromY: number, toX: number, toY: number, lineWidth: number): void {
        if (lineCount === LINE_COUNT) {
            // The canvas can't hold any more
            cycle.startNew();
            return;
        }
        starts[lineCount * 2] = fromX;
        starts[lineCount * 2 + 1] = fromY;
        ends[lineCount * 2] = toX;
        ends[lineCount * 2 + 1] = toY;
        widths[lineCount] = lineWidth;
        paints[lineCount] = can.paint;
        lineCount++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How the can swings with one paint in it: how fast, from where, and how far, each way. */
interface Swing {
    readonly paint: number;
    readonly speedX: number;
    readonly speedY: number;
    readonly phaseX: number;
    readonly phaseY: number;
    readonly sizeX: number;
    readonly sizeY: number;
    readonly middleX: number;
    readonly middleY: number;
}

/** How long each paint lasts. */
const SWING_SECONDS = 17;
const STEP_SECONDS = 1 / 200;
/** The least that the can moves before there's a new line. */
const SPACE = 0.007;
