import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A board of pins that balls bounce down through, into a row of bins. Every
 * ball starts from the same funnel, but the smallest difference sends it to
 * the other side of a pin. So where one lands is chance, and where hundreds
 * land is a bell curve. Once the bins are full, they empty, and it starts
 * again.
 *
 * Lengths are in widths of the board, from its top left corner.
 */
export interface GaltonBoardModel {
    /** The balls that are falling. Only the first `ballCount` are on the board. */
    readonly balls: readonly Ball[];
    readonly ballCount: number;
    /** How many balls have come to rest in each bin. */
    readonly binCounts: readonly number[];
    /** How many balls have ever landed in a bin, and which bin the last was. */
    readonly landingCount: number;
    readonly lastBin: number;
    /** How far the balls in the bins have fallen out, once the bins open, or 0 while they're shut. */
    readonly emptyingDrop: number;
    /** Where the funnel is. */
    readonly funnelX: number;
    /** Slides the funnel to the pin of the top row that's nearest to a place, so that every ball falls onto a pin. */
    readonly moveFunnelTo: (x: number) => void;
    ballsPerMinute: number;
    /** How many rows of pins there are, above the bins. */
    rowCount: number;
    /** Empties the bins. */
    readonly empty: () => void;
    readonly update: (deltaMs: number) => void;
}

export interface Ball {
    x: number;
    y: number;
    speedX: number;
    speedY: number;
    /** The bin it's in, and its place among the balls there, once it's past the pins. */
    bin: number;
    place: number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GaltonBoardModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the board, with its bins empty. */
export function createGaltonBoardModel({ random }: GaltonBoardModelOptions): GaltonBoardModel {
    const balls = Array.from({ length: MOST_FALLING }, createBall);
    const binCounts = Array.from({ length: BIN_COUNT }, () => 0);
    /** How many balls are in each bin, or on their way down it. */
    const placesTaken = Array.from({ length: BIN_COUNT }, () => 0);
    let ballCount = 0;
    let landingCount = 0;
    let lastBin = 0;
    let funnelX = 0.5;
    let funnelTo = funnelX;
    let ballsPerMinute = 360;
    let rowCount = MOST_ROWS;
    /** How much of the next ball is ready to fall. */
    let ready = 1;
    let isFull = false;
    let fullMs = 0;
    let emptyingMs = 0;

    return {
        balls,
        get ballCount() {
            return ballCount;
        },
        binCounts,
        get landingCount() {
            return landingCount;
        },
        get lastBin() {
            return lastBin;
        },
        get emptyingDrop() {
            return 0.5 * GRAVITY * (emptyingMs / 1000) ** 2;
        },
        get funnelX() {
            return funnelX;
        },
        moveFunnelTo(x) {
            const inside = Math.min(1 - FUNNEL_MARGIN, Math.max(FUNNEL_MARGIN, x));
            funnelTo = (Math.floor(inside / PIN_GAP) + 0.5) * PIN_GAP;
        },
        get ballsPerMinute() {
            return ballsPerMinute;
        },
        set ballsPerMinute(value) {
            ballsPerMinute = value;
        },
        get rowCount() {
            return rowCount;
        },
        set rowCount(value) {
            if (value === rowCount) return;
            rowCount = value;
            empty();
        },
        empty,
        update(deltaMs) {
            if (deltaMs === 0) return;
            const most = (FUNNEL_SPEED * deltaMs) / 1000;
            funnelX += Math.min(most, Math.max(-most, funnelTo - funnelX));
            if (emptyingMs > 0) {
                emptyingMs += deltaMs;
                if (emptyingMs > EMPTYING_MS) shut();
            }
            else if (isFull && ballCount === 0) {
                fullMs += deltaMs;
                if (fullMs > SHOWN_FULL_MS) empty();
            }
            const steps = Math.ceil(deltaMs / STEP_MS);
            const stepMs = deltaMs / steps;
            for (let step = 0; step < steps; step++) {
                if (!isFull && emptyingMs === 0) pour(stepMs);
                for (let i = ballCount - 1; i >= 0; i--) {
                    if (balls[i].bin < 0) bounce(balls[i], stepMs / 1000);
                    else if (dropIntoPlace(balls[i], stepMs / 1000)) remove(i);
                }
            }
        },
    };

    function pour(stepMs: number): void {
        ready += (stepMs / 60_000) * ballsPerMinute;
        if (ready < 1 || ballCount === MOST_FALLING) return;
        ready -= 1;
        const ball = balls[ballCount++];
        ball.x = funnelX + (random.next() - 0.5) * FUNNEL_WIDTH;
        ball.y = findFunnelFoot(rowCount);
        ball.speedX = (random.next() - 0.5) * 0.04;
        ball.speedY = 0.1;
        ball.bin = -1;
    }

    /** Moves a ball through the pins. It bounces off each pin that it meets, and off the sides of the board. */
    function bounce(ball: Ball, seconds: number): void {
        ball.speedY += GRAVITY * seconds;
        ball.speedX -= ball.speedX * Math.min(1, RUBBING * seconds);
        ball.x += ball.speedX * seconds;
        ball.y += ball.speedY * seconds;
        if (ball.x < BALL_RADIUS || ball.x > 1 - BALL_RADIUS) {
            ball.x = Math.min(1 - BALL_RADIUS, Math.max(BALL_RADIUS, ball.x));
            ball.speedX = -ball.speedX * SPRING;
        }
        // Only the rows just above and just below it can be near enough
        const row = Math.round((ball.y - FIRST_ROW_Y) / ROW_HEIGHT);
        if (row >= MOST_ROWS - rowCount && row < MOST_ROWS) {
            const first = findFirstPin(row);
            const pinX = first + Math.round((ball.x - first) / PIN_GAP) * PIN_GAP;
            const pinY = FIRST_ROW_Y + row * ROW_HEIGHT;
            const dx = ball.x - pinX;
            const dy = ball.y - pinY;
            const apart = Math.hypot(dx, dy);
            if (apart < BALL_RADIUS + PIN_RADIUS && apart > 0) {
                const outX = dx / apart;
                const outY = dy / apart;
                const inward = ball.speedX * outX + ball.speedY * outY;
                ball.x = pinX + outX * (BALL_RADIUS + PIN_RADIUS);
                ball.y = pinY + outY * (BALL_RADIUS + PIN_RADIUS);
                if (inward < 0) {
                    ball.speedX -= (1 + SPRING) * inward * outX;
                    ball.speedY -= (1 + SPRING) * inward * outY;
                }
            }
        }
        if (ball.y < BINS_TOP) return;
        ball.bin = Math.min(BIN_COUNT - 1, Math.max(0, Math.floor(ball.x / BIN_WIDTH)));
        ball.place = placesTaken[ball.bin]++;
        if (placesTaken[ball.bin] >= BIN_CAPACITY) isFull = true;
    }

    /** Moves a ball down its bin, and returns whether it has come to rest. */
    function dropIntoPlace(ball: Ball, seconds: number): boolean {
        ball.speedY += GRAVITY * seconds;
        ball.y += ball.speedY * seconds;
        ball.x += (findPlaceX(ball.bin, ball.place) - ball.x) * Math.min(1, seconds * 18);
        if (ball.y < findPlaceY(ball.place)) return false;
        binCounts[ball.bin]++;
        landingCount++;
        lastBin = ball.bin;
        return true;
    }

    /** Takes a ball out of the ones that are falling, and moves the last of them into its place in the list. */
    function remove(index: number): void {
        const removed = balls[index];
        ballCount--;
        balls[index] = balls[ballCount];
        balls[ballCount] = removed;
    }

    function empty(): void {
        if (emptyingMs === 0) emptyingMs = 1;
        ballCount = 0;
    }

    function shut(): void {
        emptyingMs = 0;
        fullMs = 0;
        isFull = false;
        binCounts.fill(0);
        placesTaken.fill(0);
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const BOARD_HEIGHT = 1.25;
export const BALL_RADIUS = 0.0085;
export const PIN_RADIUS = 0.008;
export const BIN_COUNT = 17;
export const BIN_WIDTH = 1 / BIN_COUNT;
/** Where the bins start, and where their floor is. */
export const BINS_TOP = 0.8;
export const BINS_FOOT = 1.22;
export const MOST_ROWS = 12;
/** How many rows of pins the visitor can choose, and how widely each spreads the balls: the standard deviation, in bins, of a few thousand that fell. */
export const ROW_CHOICES: readonly { readonly rowCount: number; readonly spread: number }[] = [
    { rowCount: 4, spread: 1.22 }, { rowCount: 8, spread: 1.84 }, { rowCount: MOST_ROWS, spread: 2.4 },
];
export const ROW_HEIGHT = 0.05;
export const FIRST_ROW_Y = 0.17;
/** How far apart two pins in a row are. */
export const PIN_GAP = BIN_WIDTH;
/** How wide the funnel's mouth is, and how near the sides it can go. */
export const FUNNEL_WIDTH = 0.012;
export const FUNNEL_MARGIN = 0.12;
/** How many balls fit in a bin. */
export const BIN_CAPACITY = 72;

/** Returns how far down the funnel's mouth is: just over the first row of pins. */
export function findFunnelFoot(rowCount: number): number {
    return FIRST_ROW_Y + (MOST_ROWS - rowCount) * ROW_HEIGHT - 0.045;
}

/** Returns where the first pin of a row is. Each row is half a gap to one side of the last. The pins of the last row are over the walls between the bins. */
export function findFirstPin(row: number): number {
    return (MOST_ROWS - 1 - row) % 2 === 0 ? 0 : PIN_GAP / 2;
}

/** Returns where a ball rests, by its bin and its place among the balls there. They lie three to a layer. */
export function findPlaceX(bin: number, place: number): number {
    const layer = Math.floor(place / BALLS_PER_LAYER);
    // One layer leans to the left, and the next to the right, so that each sits in the hollows of the one below
    return (bin + 0.5) * BIN_WIDTH + (place % BALLS_PER_LAYER - 1) * 2.02 * BALL_RADIUS + (layer % 2 === 0 ? -0.002 : 0.002);
}

export function findPlaceY(place: number): number {
    return BINS_FOOT - BALL_RADIUS - Math.floor(place / BALLS_PER_LAYER) * LAYER_HEIGHT;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const BALLS_PER_LAYER = 3;
const LAYER_HEIGHT = 1.98 * BALL_RADIUS;
const MOST_FALLING = 60;
/** Gentler than on a real board of this size, so that a ball can be followed. */
const GRAVITY = 1.5;
/** How much of its speed a ball keeps as it bounces. */
const SPRING = 0.35;
/** How quickly a ball loses its speed to the side, as it rubs against the glass, as a share a second. */
const RUBBING = 3;
const STEP_MS = 4;
const FUNNEL_SPEED = 2;
const SHOWN_FULL_MS = 6000;
const EMPTYING_MS = 900;

function createBall(): Ball {
    return { x: 0, y: 0, speedX: 0, speedY: 0, bin: -1, place: 0 };
}
