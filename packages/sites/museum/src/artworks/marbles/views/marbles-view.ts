import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { findGlyph, listGlyphRuns } from '@mvtjs/game-kit/pixel-glyphs';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { BRIDGE_COUNT, type MarblesModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MarblesViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch drops a marble. */
    readonly model: MarblesModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the board: a hopper on the right, the track with its bridges, and what the bridges say below it. */
export function MarblesView({ model, width, height }: MarblesViewBindings): Container {
    const track = createTrack(width);
    const board = drawBoard(width, height, track);
    const plates = drawPlates(track);
    // A digit's two faces, for each bridge
    const ones = Array.from({ length: BRIDGE_COUNT }, (_, i) => drawOne(track.findX(i)));
    const noughts = Array.from({ length: BRIDGE_COUNT }, (_, i) => drawNought(track.findX(i)));
    const bridges = Array.from({ length: BRIDGE_COUNT }, (_, i) => drawBridge(track.findX(i), track.findY(i)));
    const marbles = Array.from({ length: MOST_MARBLES }, drawMarble);
    const total = new Graphics();
    const view = new Container({ children: [board, ...marbles, ...bridges, plates, ...noughts, ...ones, total] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: model.drop });

    // Presentation state: how far each bridge has swung open, from 0 to 1
    const swings = Array.from({ length: BRIDGE_COUNT }, (_, i) => (model.isShut[i] ? 0 : 1));
    let drawnTotal = -1;
    setUpdate(view, (deltaMs) => {
        const share = 1 - Math.exp(-deltaMs / SWING_MS);
        for (let i = 0; i < BRIDGE_COUNT; i++) swings[i] += ((model.isShut[i] ? 0 : 1) - swings[i]) * share;
    });
    setRefresh(view, () => {
        for (let i = 0; i < BRIDGE_COUNT; i++) {
            bridges[i].rotation = track.slope + swings[i] * OPEN_ANGLE;
            ones[i].visible = model.isShut[i];
            noughts[i].visible = !model.isShut[i];
        }
        for (let i = 0; i < marbles.length; i++) {
            const marble = model.marbles[i];
            const drawn = marbles[i];
            drawn.visible = marble !== undefined;
            if (marble === undefined) continue;
            const { bridge, isFalling, progress, number } = marble;
            drawn.tint = MARBLE_COLOURS[number % MARBLE_COLOURS.length];
            if (isFalling) {
                drawn.position.set(track.findX(bridge), track.findY(bridge) - MARBLE_RADIUS + progress * progress * FALL);
            }
            else if (bridge === 0) {
                // Out of the hopper, and down onto the track
                drawn.position.set(track.findX(-1) + (track.findX(0) - track.findX(-1)) * progress, HOPPER_Y + (track.findY(0) - MARBLE_RADIUS - HOPPER_Y) * progress * progress);
            }
            else {
                const at = bridge - 1 + progress;
                drawn.position.set(track.findX(at), track.findY(at) - MARBLE_RADIUS);
            }
        }
        if (model.total === drawnTotal) return;
        drawnTotal = model.total;
        drawTotal(total, drawnTotal, width, height);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Where the track is, by the number of a bridge along it, which can be a fraction. */
interface Track {
    readonly findX: (bridge: number) => number;
    readonly findY: (bridge: number) => number;
    /** How steep it is, as an angle. */
    readonly slope: number;
}

const BRIDGE_GAP = 62;
const TRACK_Y = 118;
/** How far the track drops from one bridge to the next. */
const DROP = 13;
const BRIDGE_LENGTH = 34;
const OPEN_ANGLE = 1.5;
const SWING_MS = 55;
const HOPPER_Y = 60;
const MARBLE_RADIUS = 11;
/** How far a marble falls, to well behind the plates. */
const FALL = 190;
const PLATE_Y = 316;
const PLATE_SIZE = 54;
/** As many as can be on the board at once, with room to spare. */
const MOST_MARBLES = 28;
const MARBLE_COLOURS: readonly number[] = [0xe4572e, 0xf3a712, 0x4a9d9c, 0x3f6fb5, 0xd65d8a, 0x7bae4a];
const BRASS = 0xc9973f;
const INK = 0x2a1b12;

function createTrack(width: number): Track {
    return {
        findX: (bridge) => width - 128 - bridge * BRIDGE_GAP,
        findY: (bridge) => TRACK_Y + bridge * DROP,
        slope: -Math.atan(DROP / BRIDGE_GAP),
    };
}

function drawBoard(width: number, height: number, { findX, findY }: Track): Graphics {
    const board = new Graphics().rect(0, 0, width, height).fill(0xd9a873);
    // The grain of the wood, in long lines that never quite run level
    for (let i = 0; i < 46; i++) {
        const y = (i + 0.5) * (height / 46);
        const lean = 5 * Math.sin(i * 1.7);
        board.moveTo(0, y).bezierCurveTo(width * 0.3, y + lean, width * 0.6, y - lean, width, y + 3 * Math.sin(i * 0.9))
            .stroke({ color: 0x9c6636, width: 1 + (i % 3) * 0.7, alpha: 0.16 + 0.10 * Math.abs(Math.sin(i * 2.3)) });
    }
    // The chutes behind the bridges, cut into the wood
    for (let i = 0; i < BRIDGE_COUNT; i++) {
        board.roundRect(findX(i) - 16, findY(i) - 2, 32, PLATE_Y - findY(i) + 20, 6).fill({ color: 0x5b3a22, alpha: 0.55 });
        board.rect(findX(i) - 16, findY(i) + 2, 4, PLATE_Y - findY(i)).fill({ color: INK, alpha: 0.25 });
    }
    // The track, between one bridge and the next, and on to the end of it on the left
    for (let i = 0; i < BRIDGE_COUNT; i++) {
        const from = i + (0.5 * BRIDGE_LENGTH) / BRIDGE_GAP;
        const to = i + 1 - (0.5 * BRIDGE_LENGTH) / BRIDGE_GAP;
        board.moveTo(findX(from), findY(from) + 6).lineTo(findX(to), findY(to) + 6).stroke({ color: INK, width: 8, alpha: 0.28 });
        board.moveTo(findX(from), findY(from) + 3).lineTo(findX(to), findY(to) + 3).stroke({ color: BRASS, width: 6 });
    }
    // The hopper, with marbles waiting in it
    const mouth = findX(-1);
    board.moveTo(mouth + 48, 14).lineTo(mouth + 48, 60).lineTo(mouth + 8, 84).lineTo(mouth - 26, 84).lineTo(mouth - 40, 54).lineTo(mouth - 40, 14).closePath()
        .fill({ color: 0x5b3a22, alpha: 0.55 }).stroke({ color: BRASS, width: 5 });
    WAITING.forEach(([x, y], i) => {
        board.circle(mouth + x, y, MARBLE_RADIUS).fill(MARBLE_COLOURS[(i * 5 + 2) % MARBLE_COLOURS.length]);
        board.circle(mouth + x - 3.5, y - 3.5, 3).fill({ color: 0xffffff, alpha: 0.6 });
    });
    return board;
}

/** The marbles that wait in the hopper, from the middle of its mouth. */
const WAITING: readonly (readonly [number, number])[] = [[-24, 26], [0, 24], [24, 27], [-13, 46], [11, 45], [33, 48], [-4, 67]];

/** The plates that the digits are on. They hide the marbles that have fallen. */
function drawPlates({ findX }: Track): Graphics {
    const plates = new Graphics();
    const left = findX(BRIDGE_COUNT - 1) - PLATE_SIZE / 2 - 14;
    plates.roundRect(left, PLATE_Y - 12, findX(0) + PLATE_SIZE / 2 + 14 - left, PLATE_SIZE + 24, 10).fill(0x3b2618);
    for (let i = 0; i < BRIDGE_COUNT; i++) plates.roundRect(findX(i) - PLATE_SIZE / 2, PLATE_Y, PLATE_SIZE, PLATE_SIZE, 6).fill(0xf3e6cf);
    return plates;
}

function drawOne(x: number): Graphics {
    return new Graphics()
        .roundRect(x - PLATE_SIZE / 2, PLATE_Y, PLATE_SIZE, PLATE_SIZE, 6).fill(0xe4572e)
        .roundRect(x - 4.5, PLATE_Y + 11, 9, PLATE_SIZE - 22, 3).fill(0xfff6e6);
}

function drawNought(x: number): Graphics {
    return new Graphics().ellipse(x, PLATE_Y + PLATE_SIZE / 2, 10, 14).stroke({ color: 0xb79d7c, width: 7 });
}

/** A bridge, which swings on its left end. */
function drawBridge(x: number, y: number): Graphics {
    const bridge = new Graphics()
        .roundRect(0, -1, BRIDGE_LENGTH + 2, 7, 3).fill(0x8b2f1d)
        .circle(0, 3, 5).fill(BRASS).circle(0, 3, 2).fill(INK);
    bridge.position.set(x - BRIDGE_LENGTH / 2, y + (0.5 * BRIDGE_LENGTH * DROP) / BRIDGE_GAP);
    return bridge;
}

/** A white marble, for tinting. */
function drawMarble(): Graphics {
    return new Graphics().circle(0, 0, MARBLE_RADIUS).fill(0xffffff).circle(2, 2.5, MARBLE_RADIUS - 3).fill({ color: 0x000000, alpha: 0.10 })
        .circle(-3.5, -3.5, 3).fill({ color: 0xffffff, alpha: 0.9 });
}

/** Writes the total in brass studs, in the middle below the plates. */
function drawTotal(target: Graphics, total: number, width: number, height: number): void {
    const text = String(total);
    const stud = 9;
    target.clear();
    for (let i = 0; i < text.length; i++) {
        const glyph = findGlyph(text.charCodeAt(i));
        if (glyph === undefined) continue;
        const left = width / 2 - (text.length * 6 - 1) * stud * 0.5 + i * 6 * stud;
        for (const [column, row, length] of listGlyphRuns(glyph)) {
            for (let j = 0; j < length; j++) {
                const x = left + (column + j + 0.5) * stud;
                const y = height - 108 + (row + 0.5) * stud;
                target.circle(x + 1, y + 1.5, stud * 0.44).fill({ color: INK, alpha: 0.4 }).circle(x, y, stud * 0.44).fill(0x4a2d1a);
            }
        }
    }
}
