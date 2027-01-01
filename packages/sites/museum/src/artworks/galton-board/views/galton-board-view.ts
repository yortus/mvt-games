import { Container, Graphics, GraphicsContext, Rectangle } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { MACHINE_COLOURS } from '../../shared';
import {
    BALL_RADIUS, BIN_CAPACITY, BIN_COUNT, BIN_WIDTH, BINS_FOOT, BINS_TOP, BOARD_HEIGHT, findFirstPin, findFunnelFoot, findPlaceX, findPlaceY, FIRST_ROW_Y, type GaltonBoardModel, MOST_ROWS, PIN_GAP, PIN_RADIUS, ROW_CHOICES, ROW_HEIGHT,
} from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface GaltonBoardViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag moves the funnel. */
    readonly model: GaltonBoardModel;
    /** How wide the board is. Its height follows from that. */
    readonly width: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the board, with its funnel, its pins and its bins, and the curve that the balls pile up toward. */
export function GaltonBoardView({ model, width }: GaltonBoardViewBindings): Container {
    const ball = drawBall(width);
    // Every place in the bins has its ball already, and shows it once it's there
    const resting = Array.from({ length: BIN_COUNT }, (_, bin) => Array.from({ length: BIN_CAPACITY }, (_unused, place) => (
        new Graphics({ context: ball, x: findPlaceX(bin, place) * width, y: findPlaceY(place) * width, visible: false })
    )));
    const pile = new Container({ children: resting.flat() });
    const falling = model.balls.map(() => new Graphics({ context: ball, visible: false }));
    const pins = new Graphics();
    const curve = new Graphics();
    const funnel = drawFunnel(width);
    const view = new Container({ children: [drawBoard(width), curve, pile, pins, ...falling, drawWalls(width), funnel] });
    view.on('destroyed', () => ball.destroy());

    view.boundsArea = new Rectangle(0, 0, width, BOARD_HEIGHT * width);
    view.cursor = 'pointer';
    const moveFunnel = (x: number): void => model.moveFunnelTo(x / width);
    listenToPointer({ target: view, onPressed: moveFunnel, onMoved: moveFunnel });

    let drawnRows = -1;
    const shownCounts = resting.map(() => 0);
    setRefresh(view, () => {
        if (drawnRows !== model.rowCount) {
            drawnRows = model.rowCount;
            drawPins(pins, drawnRows, width);
            drawCurve(curve, ROW_CHOICES.find(({ rowCount }) => rowCount === drawnRows)?.spread ?? 1, width);
        }
        funnel.position.set(model.funnelX * width, findFunnelFoot(drawnRows) * width);
        curve.x = model.funnelX * width;
        for (let bin = 0; bin < BIN_COUNT; bin++) {
            const count = model.binCounts[bin];
            while (shownCounts[bin] < count) resting[bin][shownCounts[bin]++].visible = true;
            while (shownCounts[bin] > count) resting[bin][--shownCounts[bin]].visible = false;
        }
        pile.y = model.emptyingDrop * width;
        for (let i = 0; i < falling.length; i++) {
            const isThere = i < model.ballCount;
            falling[i].visible = isThere;
            if (isThere) falling[i].position.set(model.balls[i].x * width, model.balls[i].y * width);
        }
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const { paper, paperLine, ink, faintInk, brass, darkBrass, paleBrass, darkSteel, paleSteel, red, blue } = MACHINE_COLOURS;
/** How high the curve is for each bin of the spread: about as high as the balls are when the first bin is full. */
const CURVE_HEIGHT = findPlaceY(0) - findPlaceY(BIN_CAPACITY);

function drawBall(width: number): GraphicsContext {
    const radius = BALL_RADIUS * width;
    return new GraphicsContext().circle(0, 0, radius).fill(red).circle(-radius * 0.3, -radius * 0.35, radius * 0.32).fill(0xf0a08c);
}

function drawBoard(width: number): Graphics {
    const board = new Graphics().rect(0, 0, width, BOARD_HEIGHT * width).fill(paper);
    // The bins' own paper, with a line for every ten balls or so
    board.rect(0, BINS_TOP * width, width, (BINS_FOOT - BINS_TOP) * width).fill(0xfdfaf1);
    for (let place = 12; place < BIN_CAPACITY; place += 12) board.moveTo(0, findPlaceY(place) * width).lineTo(width, findPlaceY(place) * width);
    board.stroke({ color: paperLine, width: 1.5 });
    // The rail that the funnel slides along
    return board.rect(0, 0.026 * width, width, 0.012 * width).fill(darkSteel);
}

/** Draws the walls between the bins, and the floor, over the balls' edges. */
function drawWalls(width: number): Graphics {
    const walls = new Graphics();
    for (let i = 1; i < BIN_COUNT; i++) walls.rect(i * BIN_WIDTH * width - 1.5, BINS_TOP * width, 3, (BINS_FOOT - BINS_TOP) * width);
    walls.fill(darkBrass);
    return walls.rect(0, BINS_FOOT * width, width, (BOARD_HEIGHT - BINS_FOOT) * width).fill(brass).rect(0, BINS_FOOT * width, width, 3).fill(darkBrass);
}

function drawPins(pins: Graphics, rowCount: number, width: number): void {
    pins.clear();
    for (let row = MOST_ROWS - rowCount; row < MOST_ROWS; row++) {
        const y = (FIRST_ROW_Y + row * ROW_HEIGHT) * width;
        for (let x = findFirstPin(row); x <= 1.001; x += PIN_GAP) pins.circle(x * width, y, PIN_RADIUS * width);
    }
    pins.fill(darkSteel);
    for (let row = MOST_ROWS - rowCount; row < MOST_ROWS; row++) {
        const y = (FIRST_ROW_Y + row * ROW_HEIGHT) * width;
        for (let x = findFirstPin(row); x <= 1.001; x += PIN_GAP) pins.circle(x * width - 1.5, y - 1.5, PIN_RADIUS * width * 0.4);
    }
    pins.fill(paleSteel);
}

/** Draws a bell curve round an x of 0. Its height is what a pile of balls this widely spread has, once its tallest bin is full. */
function drawCurve(curve: Graphics, spread: number, width: number): void {
    curve.clear();
    const reach = Math.ceil(spread * 3.6 * 8);
    for (let i = -reach; i <= reach; i++) {
        const bins = i / 8;
        const x = bins * BIN_WIDTH * width;
        const y = (BINS_FOOT - CURVE_HEIGHT * Math.exp(-0.5 * (bins / spread) ** 2)) * width;
        if (i === -reach) curve.moveTo(x, y);
        else curve.lineTo(x, y);
    }
    curve.stroke({ color: blue, width: 3.5, join: 'round', alpha: 0.9 });
}

/** Draws the funnel with the middle of its mouth at (0, 0). */
function drawFunnel(width: number): Graphics {
    const unit = width / 100;
    return new Graphics()
        .rect(-0.7 * unit, -36 * unit, 1.4 * unit, 30 * unit).fill(darkSteel)
        .poly([-8 * unit, -8 * unit, 8 * unit, -8 * unit, 1.3 * unit, -2.4 * unit, 1.3 * unit, 0, -1.3 * unit, 0, -1.3 * unit, -2.4 * unit]).fill(brass).stroke({ color: darkBrass, width: 2.5, join: 'round' })
        .poly([-7 * unit, -7.4 * unit, -4 * unit, -7.4 * unit, -0.5 * unit, -2.6 * unit, -0.9 * unit, -2.6 * unit]).fill(paleBrass)
        .rect(-8.6 * unit, -9 * unit, 17.2 * unit, 1.6 * unit).fill(faintInk).stroke({ color: ink, width: 1.5 });
}
