import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { type StairsModel, STEP_COUNT } from '../models';
import { findOctaveLevel, LOWEST_NOTE, OCTAVE_COUNT } from '../stair-sounds';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface StairsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch sends the ball to a stair. */
    readonly model: StairsModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the stairs on top of a tower, the ball that hops round them, and below them the notes that sound together. */
export function StairsView({ model, width, height }: StairsViewBindings): Container {
    const tower = new Container({ position: { x: 252, y: 62 }, children: [drawTower()] });
    const shadow = new Graphics().ellipse(0, 0, 15, 7.5).fill({ color: 0x1d2340, alpha: 0.35 });
    const ball = new Graphics().circle(0, 0, BALL_RADIUS).fill(0xd8412f).circle(-4.5, -5, 4.5).fill({ color: 0xffffff, alpha: 0.75 });
    tower.addChild(shadow, ball);
    const notes = new Graphics({ position: { x: (width - STRIP_WIDTH) / 2, y: height - 26 } });
    const view = new Container({ children: [drawSky(width, height), tower, drawCurve(notes.x, notes.y), notes] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x, y) => model.hopTo(findNearestStair(x - tower.x, y - tower.y)) });

    // Presentation state: how much the notes still shine from the last landing, from 0 to 1
    let shine = 0;
    let seenLandings = model.landingCount;
    setUpdate(view, (deltaMs) => {
        shine *= Math.exp(-deltaMs / SHINE_MS);
        if (model.landingCount !== seenLandings) shine = 1;
        seenLandings = model.landingCount;
    });
    /** The stair whose notes are drawn. */
    let drawnStep = -1;
    setRefresh(view, () => {
        const { step, lastStep, hop } = model;
        const from = STAIRS[lastStep].middle;
        const to = STAIRS[step].middle;
        const x = from.x + (to.x - from.x) * hop;
        const y = from.y + (to.y - from.y) * hop;
        shadow.position.set(x, y);
        ball.position.set(x, y - BALL_RADIUS - HOP_HEIGHT * 4 * hop * (1 - hop));
        notes.alpha = 0.45 + 0.55 * shine;
        const landed = hop === 1 ? step : lastStep;
        if (landed === drawnStep) return;
        drawnStep = landed;
        drawNotes(notes, landed);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface Place {
    readonly x: number;
    readonly y: number;
}

/** A stair, by the oblong of floor that it covers and how high it is. */
interface Stair {
    readonly east: readonly [number, number];
    readonly south: readonly [number, number];
    readonly level: number;
    /** The middle of its top, in the picture. */
    readonly middle: Place;
}

// The tower is drawn from above one corner, with no perspective. East is down
// to the right, and south is down to the left. So a thing further to the
// south east looks just like one that is higher, and that's the trick: twelve
// stairs up from the first one, the path has come round to a place that is
// right in front of it, and looks the same.

/** How far each stair is above the last. */
const RISE = 12;
const WIDTH = 66;
/** How long the two longer sides are, from the middle of one corner to the next, and the two shorter ones. */
const LONG_SIDE = 330;
const SHORT_SIDE = LONG_SIDE - STEP_COUNT * RISE;
/** How far down the tower's foot is. */
const FOOT = -66;
const STAIRS = createStairs();
/** From the furthest to the nearest, so that each hides what's behind it. */
const DRAWING_ORDER: readonly number[] = [0, 1, 2, 3, 4, 11, 10, 9, 5, 6, 7, 8];

const BALL_RADIUS = 15;
const HOP_HEIGHT = 34;
const SHINE_MS = 380;
const STRIP_WIDTH = 520;
const STRIP_HEIGHT = 62;
/** One for each semitone of an octave, round the colour wheel. */
const COLOURS: readonly number[] = [0xe8695a, 0xeb8a4c, 0xecab45, 0xe2c64a, 0xb3c653, 0x79bd68, 0x4fb48c, 0x45abb0, 0x4f93c9, 0x6d7dcb, 0x9a70c0, 0xcb6a9d];
const SOUTH_WALL = 0x5a6394;
const EAST_WALL = 0x3c4470;
const HOLLOW = 0x262b4a;

/** Returns where a place is in the picture. */
function project(east: number, south: number, level: number): Place {
    return { x: (east - south) * Math.cos(Math.PI / 6), y: (east + south) / 2 - level };
}

/** Lays out the stairs: four along the east, four along the south, two back to the west, and two to the north, each with a corner at its end. */
function createStairs(): readonly Stair[] {
    const half = WIDTH / 2;
    const stairs: Stair[] = [];
    let [east, south] = [0, 0];
    const sides = [[1, 0, LONG_SIDE, 4], [0, 1, LONG_SIDE, 4], [-1, 0, SHORT_SIDE, 2], [0, -1, SHORT_SIDE, 2]] as const;
    for (const [towardEast, towardSouth, length, count] of sides) {
        add(east - half, east + half, south - half, south + half);
        // The corner at the end of the side belongs to the next one
        const treads = count - 1;
        const depth = (length - WIDTH) / treads;
        for (let i = 0; i < treads; i++) {
            const near = half + i * depth;
            const far = near + depth;
            add(
                east + (towardEast === 0 ? -half : Math.min(towardEast * near, towardEast * far)), east + (towardEast === 0 ? half : Math.max(towardEast * near, towardEast * far)),
                south + (towardSouth === 0 ? -half : Math.min(towardSouth * near, towardSouth * far)), south + (towardSouth === 0 ? half : Math.max(towardSouth * near, towardSouth * far)),
            );
        }
        east += towardEast * length;
        south += towardSouth * length;
    }
    return stairs;

    function add(west: number, eastEnd: number, north: number, southEnd: number): void {
        const level = stairs.length * RISE;
        stairs.push({ east: [west, eastEnd], south: [north, southEnd], level, middle: project((west + eastEnd) / 2, (north + southEnd) / 2, level) });
    }
}

function findNearestStair(x: number, y: number): number {
    let nearest = 0;
    let shortest = Infinity;
    STAIRS.forEach(({ middle }, i) => {
        const far = Math.hypot(middle.x - x, middle.y - y);
        if (far >= shortest) return;
        shortest = far;
        nearest = i;
    });
    return nearest;
}

function drawTower(): Graphics {
    const tower = new Graphics();
    // The hollow in the middle, which the walls round it cover the rest of
    const inside = [project(0, 0, 0), project(LONG_SIDE, 0, 4 * RISE), project(LONG_SIDE, LONG_SIDE, 8 * RISE), project(LONG_SIDE - SHORT_SIDE, LONG_SIDE, 10 * RISE)];
    tower.poly(inside.flatMap(({ x, y }) => [x, y])).fill(HOLLOW);
    for (const i of DRAWING_ORDER) {
        const { east: [west, east], south: [north, south], level } = STAIRS[i];
        // The first four look down into the hollow, and so do the last two
        const isInner = i < 4 || i > 10;
        const foot = isInner ? level - 60 : FOOT;
        face([project(west, south, level), project(east, south, level), project(east, south, foot), project(west, south, foot)], isInner ? 0x454d7c : SOUTH_WALL);
        face([project(east, north, level), project(east, south, level), project(east, south, foot), project(east, north, foot)], isInner ? 0x343b63 : EAST_WALL);
        face([project(west, north, level), project(east, north, level), project(east, south, level), project(west, south, level)], COLOURS[i]);
    }
    return tower;

    function face(corners: readonly Place[], colour: number): void {
        tower.poly(corners.flatMap(({ x, y }) => [x, y])).fill(colour).stroke({ color: 0x1d2340, width: 1.5, alpha: 0.55, join: 'round' });
    }
}

function drawSky(width: number, height: number): Graphics {
    return new Graphics().rect(0, 0, width, height).fill(0xf1e7d3).circle(width * 0.78, height * 0.2, 58).fill(0xf6d9a4);
}

/** Returns where a note is along the strip, from the lowest to the highest. */
function findNoteX(note: number): number {
    return ((note - LOWEST_NOTE) / (12 * OCTAVE_COUNT)) * STRIP_WIDTH;
}

/** Draws the curve that says how loud each note is. */
function drawCurve(x: number, y: number): Graphics {
    const curve = new Graphics({ position: { x, y } });
    curve.moveTo(0, 0);
    for (let note = LOWEST_NOTE; note <= LOWEST_NOTE + 12 * OCTAVE_COUNT; note++) curve.lineTo(findNoteX(note), -findOctaveLevel(note) * STRIP_HEIGHT);
    curve.lineTo(STRIP_WIDTH, 0).fill({ color: 0x1d2340, alpha: 0.1 });
    curve.moveTo(0, 0).lineTo(STRIP_WIDTH, 0).stroke({ color: 0x1d2340, width: 1.5, alpha: 0.5 });
    return curve;
}

/** Draws a stair's notes, one in each octave, each as high as it's loud. */
function drawNotes(target: Graphics, step: number): void {
    target.clear();
    for (let i = 0; i < OCTAVE_COUNT; i++) {
        const note = LOWEST_NOTE + step + 12 * i;
        const level = findOctaveLevel(note) * STRIP_HEIGHT;
        target.rect(findNoteX(note) - 4, -level, 8, level).circle(findNoteX(note), -level, 7).fill(COLOURS[step]);
    }
}
