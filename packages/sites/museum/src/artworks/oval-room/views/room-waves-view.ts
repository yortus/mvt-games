import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { CELL, COLUMNS, type RoomWavesModel, ROWS, SHAPES, TRACE_LENGTH } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface RoomWavesViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch knocks on the floor or moves the ear. */
    readonly model: RoomWavesModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the room from above, with its waves as ripples in the floor. Below it, a line shows what the ear hears. */
export function RoomWavesView({ model, width, height }: RoomWavesViewBindings): Container {
    /** How many pixels a metre is. The cells fill the picture's width. */
    const scale = width / (COLUMNS * CELL);
    const floorHeight = ROWS * CELL * scale;
    const middleX = width / 2;
    const middleY = floorHeight / 2;
    const traceY = (floorHeight + height) / 2;

    const cells = new Uint8Array(4 * COLUMNS * ROWS);
    const floor = createShaderPicture({
        name: 'oval-room', width, height: floorHeight, fragment: FRAGMENT, grid: { columns: COLUMNS, rows: ROWS, cells }, numbers: ['uShape'],
    });
    const spots = [-1, 1].map(() => drawSpot());
    const knock = new Graphics().circle(0, 0, 9).fill(AMBER);
    const ear = new Container({ children: [drawPlace(), drawEar()] });
    ear.children[1].position.y = -EAR_UP;
    const traceLine = new Graphics();
    const paper = new Graphics().rect(0, floorHeight - 1, width, height - floorHeight + 1).fill(WALL)
        .moveTo(TRACE_LEFT, traceY).lineTo(width - TRACE_RIGHT, traceY).stroke({ color: INK, width: 1.5, alpha: 0.25 });
    const smallEar = drawEar();
    smallEar.scale.set(0.8);
    smallEar.position.set(TRACE_LEFT / 2 + 4, traceY);
    const view = new Container({ children: [floor.view, ...spots, knock, ear, paper, traceLine, smallEar] });
    view.cursor = 'pointer';

    let isHoldingEar = false;
    /** How far the hand is from the ear's place while it holds it, so the ear doesn't jump to the hand. */
    const held = { x: 0, y: 0 };
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            // The badge stands above the place that it marks, and either will do to drag it by
            const asideX = x - middleX - model.ear.x * scale;
            const asideY = y - middleY - model.ear.y * scale;
            isHoldingEar = Math.abs(asideX) < EAR_REACH && asideY > -EAR_UP - EAR_REACH && asideY < PLACE_REACH;
            held.x = asideX;
            held.y = asideY;
            if (!isHoldingEar && y < floorHeight) model.knockAt((x - middleX) / scale, (y - middleY) / scale);
        },
        onMoved: (x, y) => {
            if (isHoldingEar) model.moveEar((x - held.x - middleX) / scale, (y - held.y - middleY) / scale);
        },
        onReleased: () => { isHoldingEar = false; },
    });

    setRefresh(view, () => {
        const { shapeIndex, pressures, msSinceKnock } = model;
        for (let i = 0; i < pressures.length; i++) cells[4 * i] = shade(pressures[i]);
        floor.setNumber('uShape', shapeIndex);
        floor.apply();
        floor.resendGrid();
        for (let i = 0; i < spots.length; i++) spots[i].position.set(middleX + (2 * i - 1) * SHAPES[shapeIndex].spotOut * scale, middleY);
        ear.position.set(middleX + model.ear.x * scale, middleY + model.ear.y * scale);
        knock.position.set(middleX + model.knock.x * scale, middleY + model.knock.y * scale);
        knock.alpha = Math.max(0, 1 - msSinceKnock / KNOCK_SHOWN_MS);
        drawTrace();
    });
    return view;

    /** Draws the line from the oldest pressure, on the left, to the newest. */
    function drawTrace(): void {
        const { trace, traceStart } = model;
        const step = (width - TRACE_LEFT - TRACE_RIGHT) / (TRACE_LENGTH - 1);
        traceLine.clear();
        for (let i = 0; i < TRACE_LENGTH; i++) {
            const y = traceY - Math.max(-TRACE_REACH, Math.min(TRACE_REACH, trace[(traceStart + i) % TRACE_LENGTH] * TRACE_GAIN));
            if (i === 0) traceLine.moveTo(TRACE_LEFT, y);
            else traceLine.lineTo(TRACE_LEFT + i * step, y);
        }
        traceLine.stroke({ color: RUST, width: 3, join: 'round' });
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const WALL = 0xefe6d3;
const INK = 0x2b2a33;
const AMBER = 0xffc36b;
const RUST = 0xb8472c;
/** How far the ear's badge is above the place that it listens at, in pixels. */
const EAR_UP = 56;
/** How close to the badge a press takes hold of it, and how far below its place. */
const EAR_REACH = 32;
const PLACE_REACH = 16;
const KNOCK_SHOWN_MS = 900;
const TRACE_LEFT = 92;
const TRACE_RIGHT = 36;
/** How far the line swings, at most, and for a pressure of 1. */
const TRACE_REACH = 52;
const TRACE_GAIN = 125;

/** Fits a pressure into a byte. It brings the faint ones up, so that a wave still shows once it has spread out. */
function shade(pressure: number): number {
    return Math.round(127.5 + 127.5 * Math.sign(pressure) * Math.min(1, 1.6 * Math.abs(pressure) ** 0.7));
}

/** A small mark on the floor. */
function drawSpot(): Graphics {
    return new Graphics().circle(0, 0, 12).stroke({ color: WALL, width: 2, alpha: 0.55 }).circle(0, 0, 2.5).fill({ color: WALL, alpha: 0.55 });
}

/** The place that the ear listens at, with a line up to its badge. */
function drawPlace(): Graphics {
    return new Graphics().moveTo(0, -EAR_UP + 24).lineTo(0, -9).stroke({ color: WALL, width: 2.5 }).circle(0, 0, 9).stroke({ color: WALL, width: 2.5 });
}

/** An ear on a round badge, with its middle at the origin. */
function drawEar(): Graphics {
    return new Graphics().circle(2, 3, 25).fill({ color: 0x000000, alpha: 0.28 })
        .circle(0, 0, 25).fill(WALL).stroke({ color: RUST, width: 3 })
        .moveTo(-8, -1).bezierCurveTo(-9, -17, 11, -17, 10, -2).bezierCurveTo(9, 6, 3, 6, 3, 11).bezierCurveTo(2, 17, -6, 17, -7, 10)
        .stroke({ color: INK, width: 3, cap: 'round' })
        .moveTo(-3, -1).bezierCurveTo(-3, -9, 5, -9, 5, -2).bezierCurveTo(4, 2, -1, 1, -1, 6)
        .stroke({ color: INK, width: 2.4, cap: 'round' });
}

const FRAGMENT = `
const vec2 HALF = vec2(${(COLUMNS * CELL) / 2}, ${(ROWS * CELL) / 2});

/** How far a place is outside the room, in metres, or less than 0 inside it. */
float findOutside(vec2 place) {
    if (uShape > 1.5) {
        vec2 past = abs(place) - 5.0;
        return max(past.x, past.y);
    }
    if (uShape > 0.5) return length(place) - 5.0;
    vec2 radii = vec2(7.2, 5.0);
    float share = length(place / radii);
    return share * (share - 1.0) / max(0.001, length(place / (radii * radii)));
}

float readWave(vec2 at) {
    return 2.0 * readGrid(at).r - 1.0;
}

vec3 paint(vec2 at) {
    vec2 place = (2.0 * at - 1.0) * HALF;
    float outside = findOutside(place);
    vec2 cell = 0.7 / vec2(${COLUMNS}.0, ${ROWS}.0);
    float wave = readWave(at);
    float slope = readWave(at + cell) - readWave(at - cell);
    vec3 floorColour = vec3(0.070, 0.215, 0.245);
    vec3 crest = vec3(0.98, 0.76, 0.42);
    vec3 trough = vec3(0.015, 0.060, 0.110);
    vec3 colour = wave > 0.0 ? mix(floorColour, crest, min(1.0, 1.5 * wave)) : mix(floorColour, trough, min(1.0, -1.8 * wave));
    colour += 0.35 * slope * vec3(0.75, 0.95, 1.0);
    // The walls stand up from the floor, and shade its edge
    colour *= 0.72 + 0.28 * smoothstep(0.0, 0.35, -outside);
    vec3 wall = vec3(0.937, 0.902, 0.827) * (0.80 + 0.20 * smoothstep(0.0, 0.10, outside));
    return mix(colour, wall, smoothstep(-0.02, 0.02, outside));
}
`;
