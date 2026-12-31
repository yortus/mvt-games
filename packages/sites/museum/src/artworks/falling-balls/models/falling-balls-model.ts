import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A bar on the board, from one end to the other. Its note depends on its length. */
export interface Bar {
    readonly fromX: number;
    readonly fromY: number;
    readonly toX: number;
    readonly toY: number;
    /** As a MIDI note number. */
    readonly note: number;
}

export interface Ball {
    readonly x: number;
    readonly y: number;
}

/** One ball striking one bar. */
export interface Hit {
    readonly bar: Bar;
    readonly x: number;
    readonly y: number;
    /** How hard, from 0 to 1. */
    readonly strength: number;
}

/**
 * A board with bars on it, and balls that fall from a spout at the top. A
 * ball bounces off each bar that it meets, and the bar sounds its note, as a
 * xylophone's would: a short bar is higher than a long one.
 *
 * The visitor draws the bars. There's room for a few (`MOST_BARS`), and then
 * the oldest makes way for each new one.
 *
 * Lengths are measured in heights of the board, which is `BOARD_WIDTH` wide.
 */
export interface FallingBallsModel {
    readonly bars: readonly Bar[];
    /** How many times the bars have changed. */
    readonly barsVersion: number;
    /** The bar that the visitor is drawing, once it's long enough to be one. */
    readonly draftBar: Bar | undefined;
    readonly balls: readonly Ball[];
    /** How many times a ball has struck a bar, hard enough to hear. */
    readonly hitCount: number;
    /** Returns the hit that was number `count`, for one of the last `RECENT_HIT_COUNT`. */
    readonly hitAt: (count: number) => Hit;
    /** How many balls fall a minute. */
    ballsPerMinute: number;
    /** Starts to draw a bar from a place. */
    readonly startBar: (x: number, y: number) => void;
    /** Moves the end of the bar that's being drawn. */
    readonly stretchBar: (x: number, y: number) => void;
    /** Leaves the bar where it is. One that's too short to be a bar drops a ball there instead. */
    readonly finishBar: () => void;
    readonly clearBars: () => void;
    /** Puts back the bars that it started with. */
    readonly restoreBars: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FallingBallsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the board, with a few bars that each ball strikes on its way down. */
export function createFallingBallsModel({ random }: FallingBallsModelOptions): FallingBallsModel {
    const firstBars = chooseBars(random);
    let bars: Bar[] = [...firstBars];
    let barsVersion = 0;
    let draft: { fromX: number; fromY: number; toX: number; toY: number } | undefined;
    const balls: MovingBall[] = [];
    const hits: Hit[] = [];
    let hitCount = 0;
    let ballsPerMinute = 26;
    /** How much of the gap before the next ball has gone by, from 0 to 1. */
    let untilBall = 0.8;

    return {
        get bars() {
            return bars;
        },
        get barsVersion() {
            return barsVersion;
        },
        get draftBar() {
            return draft === undefined || measureLength(draft) < SHORTEST_BAR ? undefined : createBar(draft);
        },
        balls,
        get hitCount() {
            return hitCount;
        },
        hitAt: (count) => hits[count % RECENT_HIT_COUNT],
        get ballsPerMinute() {
            return ballsPerMinute;
        },
        set ballsPerMinute(value) {
            ballsPerMinute = value;
        },
        startBar(x, y) {
            draft = { fromX: x, fromY: y, toX: x, toY: y };
        },
        stretchBar(x, y) {
            if (draft !== undefined) draft = { ...draft, toX: x, toY: y };
        },
        finishBar() {
            if (draft === undefined) return;
            if (measureLength(draft) >= SHORTEST_BAR) setBars([...bars, createBar(draft)].slice(-MOST_BARS));
            else addBall(draft.fromX, draft.fromY);
            draft = undefined;
        },
        clearBars() {
            setBars([]);
        },
        restoreBars() {
            setBars([...firstBars]);
        },
        update(deltaMs) {
            untilBall += (deltaMs / 60_000) * ballsPerMinute;
            if (untilBall >= 1) {
                untilBall %= 1;
                // Never from quite the same place, or every ball would follow the last
                addBall(SPOUT.x + random.between(-0.004, 0.004), SPOUT.y);
            }
            const steps = Math.ceil(deltaMs / LONGEST_STEP_MS);
            for (let i = balls.length - 1; i >= 0; i--) {
                for (let step = 0; step < steps; step++) moveBall(balls[i], bars, deltaMs / steps / 1000, addHit);
                balls[i].ageMs += deltaMs;
                if (balls[i].y > 1 + BALL_RADIUS || balls[i].ageMs > MOST_AGE_MS) balls.splice(i, 1);
            }
        },
    };

    function setBars(next: Bar[]): void {
        bars = next;
        barsVersion++;
    }

    function addBall(x: number, y: number): void {
        if (balls.length === MOST_BALLS) balls.shift();
        balls.push({ x, y, speedX: 0, speedY: 0, ageMs: 0 });
    }

    function addHit(bar: Bar, x: number, y: number, speed: number): void {
        if (speed < SOFTEST_HIT) return;
        hitCount++;
        hits[hitCount % RECENT_HIT_COUNT] = { bar, x, y, strength: Math.min(1, speed / HARDEST_HIT) };
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const BOARD_WIDTH = 4 / 3;
export const BALL_RADIUS = 0.014;
/** Where the balls fall from. */
export const SPOUT = { x: BOARD_WIDTH / 2, y: 0.075 } as const;
export const MOST_BALLS = 16;
/** How many of the last hits the model keeps. Far fewer than this can happen in one tick. */
export const RECENT_HIT_COUNT = 16;
const MOST_BARS = 9;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface MovingBall {
    x: number;
    y: number;
    speedX: number;
    speedY: number;
    ageMs: number;
}

const GRAVITY = 0.95;
/** How much of its speed a ball keeps as it bounces. */
const BOUNCE = 0.8;
const LONGEST_STEP_MS = 5;
/** How long a ball lasts, so that one that has come to rest between two bars isn't there for ever. */
const MOST_AGE_MS = 16_000;
/** The speeds of the softest hit that's heard, and of one that's as loud as they get, in heights a second. */
const SOFTEST_HIT = 0.09;
const HARDEST_HIT = 1.1;
const SHORTEST_BAR = 0.05;

/** A bar this long sounds middle C. One half as long sounds two octaves higher. */
const MIDDLE_C_LENGTH = 0.27;
const MIDDLE_C = 60;
const LOWEST_NOTE = 45;
const HIGHEST_NOTE = 79;
/** How long the bars are that it starts with. */
const FIRST_LENGTHS: readonly number[] = [0.31, 0.2, 0.26, 0.17, 0.36, 0.23];
/** The five notes of the scale that the bars are tuned to, in semitones from C. */
const SCALE: readonly number[] = [0, 2, 4, 7, 9];

function createBar({ fromX, fromY, toX, toY }: Omit<Bar, 'note'>): Bar {
    return { fromX, fromY, toX, toY, note: findNote(measureLength({ fromX, fromY, toX, toY })) };
}

function measureLength({ fromX, fromY, toX, toY }: Omit<Bar, 'note'>): number {
    return Math.hypot(toX - fromX, toY - fromY);
}

/** Returns a bar's note. Its pitch goes as one over the square of its length, and then it's tuned to the nearest note of the scale. */
function findNote(length: number): number {
    const exact = Math.min(HIGHEST_NOTE, Math.max(LOWEST_NOTE, MIDDLE_C - 24 * Math.log2(length / MIDDLE_C_LENGTH)));
    let nearest = MIDDLE_C;
    for (let note = LOWEST_NOTE; note <= HIGHEST_NOTE; note++) {
        if (SCALE.includes(note % 12) && Math.abs(note - exact) < Math.abs(nearest - exact)) nearest = note;
    }
    return nearest;
}

/** Moves a ball on by a short step, and bounces it off the bars. */
function moveBall(ball: MovingBall, bars: readonly Bar[], seconds: number, onHit: (bar: Bar, x: number, y: number, speed: number) => void): void {
    ball.speedY += GRAVITY * seconds;
    ball.x += ball.speedX * seconds;
    ball.y += ball.speedY * seconds;
    for (let i = 0; i < bars.length; i++) {
        const bar = bars[i];
        const alongX = bar.toX - bar.fromX;
        const alongY = bar.toY - bar.fromY;
        const share = Math.min(1, Math.max(0, ((ball.x - bar.fromX) * alongX + (ball.y - bar.fromY) * alongY) / (alongX * alongX + alongY * alongY)));
        const x = bar.fromX + share * alongX;
        const y = bar.fromY + share * alongY;
        const apart = Math.hypot(ball.x - x, ball.y - y);
        if (apart >= BALL_RADIUS || apart === 0) continue;
        const outX = (ball.x - x) / apart;
        const outY = (ball.y - y) / apart;
        ball.x = x + outX * BALL_RADIUS;
        ball.y = y + outY * BALL_RADIUS;
        const speed = -(ball.speedX * outX + ball.speedY * outY);
        if (speed <= 0) continue;
        ball.speedX += (1 + BOUNCE) * speed * outX;
        ball.speedY += (1 + BOUNCE) * speed * outY;
        onHit(bar, x, y, speed);
    }
}

/** Tries several sets of bars, and returns the one that a ball strikes the most different bars of on its way down. */
function chooseBars(random: Random): Bar[] {
    let best: Bar[] = [];
    let mostStruck = -1;
    for (let i = 0; i < 40; i++) {
        const bars = placeBars(random);
        const struck = countBarsStruck(bars);
        if (struck <= mostStruck) continue;
        mostStruck = struck;
        best = bars;
    }
    return best;
}

/** Places six bars, one below another, that slope to one side and then to the other. */
function placeBars(random: Random): Bar[] {
    // Each length once, in an order of its own
    const lengthsLeft = [...FIRST_LENGTHS];
    return FIRST_LENGTHS.map((_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const [length] = lengthsLeft.splice(random.nextIndex(lengthsLeft.length), 1);
        const x = BOARD_WIDTH / 2 + side * random.between(i === 0 ? 0.01 : 0.1, i === 0 ? 0.05 : 0.38);
        const y = 0.27 + i * 0.115 + random.between(-0.02, 0.02);
        const slope = -side * random.between(0.12, 0.42);
        const halfX = (Math.cos(slope) * length) / 2;
        const halfY = (Math.sin(slope) * length) / 2;
        return createBar({ fromX: x - halfX, fromY: y - halfY, toX: x + halfX, toY: y + halfY });
    });
}

function countBarsStruck(bars: readonly Bar[]): number {
    const struck = new Set<Bar>();
    for (const start of [-0.003, 0.003]) {
        const ball: MovingBall = { x: SPOUT.x + start, y: SPOUT.y, speedX: 0, speedY: 0, ageMs: 0 };
        for (let i = 0; i < 1600 && ball.y < 1; i++) moveBall(ball, bars, LONGEST_STEP_MS / 1000, (bar) => struck.add(bar));
    }
    return struck.size;
}
