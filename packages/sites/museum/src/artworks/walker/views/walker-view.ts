import { Container, Graphics, Rectangle } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { MACHINE_COLOURS } from '../../shared';
import { CRANK_LENGTH, createLeg, findJoint, type Joint, type Leg, MOST_FOOTPRINTS, poseLeg, type WalkerModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface WalkerViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag turns the crank. */
    readonly model: WalkerModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws the machine from the side, on a beach that goes by under it. The legs
 * further away are paler. On the nearest pair, the rod that the visitor can
 * change is red, and a dotted line shows where the foot goes.
 */
export function WalkerView({ model, width, height }: WalkerViewBindings): Container {
    const middleX = width / 2;
    const groundY = height * GROUND;
    const dunes = drawDunes(width, groundY);
    const pebbles = drawPebbles(width, height, groundY);
    const prints = Array.from({ length: MOST_FOOTPRINTS }, () => new Graphics().ellipse(0, 0, 17, 4.5).fill({ color: 0xa88a58, alpha: 0.75 }));
    const farLegs = new Graphics();
    const frame = drawFrame();
    const nearLegs = new Graphics();
    const paths = new Graphics();
    const wheel = drawWheel();
    const machine = new Container({ children: [farLegs, frame, paths, nearLegs, wheel], x: middleX });
    const view = new Container({ children: [drawSky(width, height, groundY), dunes, drawSand(width, height, groundY), pebbles, ...prints, machine] });

    view.boundsArea = new Rectangle(0, 0, width, height);
    view.cursor = 'pointer';
    let fromAngle = 0;
    const findAngle = (x: number, y: number): number => Math.atan2(machine.y - y, x - middleX);
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            model.isHeld = true;
            fromAngle = findAngle(x, y);
        },
        onMoved: (x, y) => {
            const angle = findAngle(x, y);
            // The short way round, across the place where the angle starts again
            model.turnBy(Math.atan2(Math.sin(angle - fromAngle), Math.cos(angle - fromAngle)));
            fromAngle = angle;
        },
        onReleased: () => { model.isHeld = false; },
    });

    let drawnRod = -1;
    setRefresh(view, () => {
        const { legs, x: walked } = model;
        machine.y = groundY - model.height * UNIT;
        // The same strip of beach again and again
        pebbles.x = -wrap(walked * UNIT, width);
        dunes.x = -wrap(walked * UNIT * 0.12, width);
        for (let i = 0; i < prints.length; i++) {
            const printX = middleX + (model.footprints[i] - walked) * UNIT;
            prints[i].visible = Number.isFinite(printX) && printX > -30 && printX < width + 30;
            if (prints[i].visible) prints[i].position.set(printX, groundY + 5);
        }
        farLegs.clear();
        nearLegs.clear();
        for (let i = 0; i < legs.length; i++) {
            const pair = i >> 1;
            drawLeg(pair === legs.length / 2 - 1 ? nearLegs : farLegs, legs[i], pair);
        }
        wheel.rotation = -model.crankAngle - ((legs.length / 2 - 1) * 2 * Math.PI) / (legs.length / 2);
        if (drawnRod === model.upperRodLength) return;
        drawnRod = model.upperRodLength;
        drawPaths(paths, drawnRod);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const { ink, brass, darkBrass, paleBrass, steel, darkSteel, paleSteel, red, blue } = MACHINE_COLOURS;
/** How long one of Jansen's units is, in pixels. */
const UNIT = 3.85;
/** How far down the picture the ground is. */
const GROUND = 0.84;
/** Each pair's rods, and what fills its triangles, from the furthest pair. */
const LEG_COLOURS: readonly { readonly rod: number; readonly fill: number }[] = [{ rod: 0xb5ab95, fill: 0xe0d8c2 }, { rod: 0x948a74, fill: 0xd2c7aa }, { rod: 0x7a5426, fill: 0xeccf8e }];
const ROD_WIDTH = 8;
const JOINT_RADIUS = 5.5;

type Rod = readonly [Joint, Joint];
const RODS: readonly Rod[] = [['crank', 'knee'], ['outside', 'ankle']];
const TRIANGLES: readonly (readonly [Joint, Joint, Joint])[] = [['hinge', 'top', 'outside'], ['knee', 'ankle', 'foot']];
const LINKS: readonly Rod[] = [['hinge', 'knee']];

function wrap(value: number, whole: number): number {
    return ((value % whole) + whole) % whole;
}

function drawLeg(target: Graphics, { joints }: Leg, pair: number): void {
    const { rod, fill } = LEG_COLOURS[pair];
    const isNear = pair === LEG_COLOURS.length - 1;
    for (const [a, b, c] of TRIANGLES) {
        moveTo(target, joints, a);
        lineTo(target, joints, b);
        lineTo(target, joints, c);
        target.closePath().fill({ color: fill, alpha: 0.9 }).stroke({ color: rod, width: ROD_WIDTH, join: 'round' });
    }
    for (const [from, to] of RODS) {
        moveTo(target, joints, from);
        lineTo(target, joints, to);
    }
    for (const [from, to] of LINKS) {
        moveTo(target, joints, from);
        lineTo(target, joints, to);
    }
    target.stroke({ color: rod, width: ROD_WIDTH, cap: 'round' });
    moveTo(target, joints, 'crank');
    lineTo(target, joints, 'top');
    target.stroke({ color: isNear ? red : rod, width: ROD_WIDTH, cap: 'round' });
    for (let i = 0; i < joints.length - 2; i += 2) target.circle(joints[i] * UNIT, -joints[i + 1] * UNIT, JOINT_RADIUS);
    target.fill(isNear ? paleBrass : fill).stroke({ color: rod, width: 2 });
    // A foot, broad enough for sand
    const foot = findJoint('foot');
    target.ellipse(joints[foot] * UNIT, -joints[foot + 1] * UNIT - 2, 13, 6).fill(isNear ? ink : rod);
}

function moveTo(target: Graphics, joints: Float64Array, joint: Joint): void {
    const at = findJoint(joint);
    target.moveTo(joints[at] * UNIT, -joints[at + 1] * UNIT);
}

function lineTo(target: Graphics, joints: Float64Array, joint: Joint): void {
    const at = findJoint(joint);
    target.lineTo(joints[at] * UNIT, -joints[at + 1] * UNIT);
}

/** Draws where the two nearest feet go in one turn of the crank, as dots a fiftieth of a turn apart. */
function drawPaths(paths: Graphics, upperRodLength: number): void {
    paths.clear();
    const leg = createLeg();
    const foot = findJoint('foot');
    for (const isOnRight of [false, true]) {
        for (let i = 0; i < 50; i++) {
            poseLeg(leg, (i / 50) * 2 * Math.PI, isOnRight, upperRodLength);
            paths.circle(leg.joints[foot] * UNIT, -leg.joints[foot + 1] * UNIT, 2.6);
        }
    }
    paths.fill({ color: blue, alpha: 0.75 });
}

/** Draws the frame, which holds the crank's axle and the two hinges. */
function drawFrame(): Graphics {
    const leg = createLeg();
    poseLeg(leg, 0, false, 50);
    const hinge = findJoint('hinge');
    const x = leg.joints[hinge] * UNIT;
    const y = -leg.joints[hinge + 1] * UNIT;
    return new Graphics()
        .moveTo(x, y).lineTo(0, 0).lineTo(-x, y).closePath().stroke({ color: darkSteel, width: 11, join: 'round' })
        .moveTo(x, y).lineTo(0, 0).lineTo(-x, y).closePath().stroke({ color: steel, width: 6, join: 'round' });
}

/** Draws the wheel on the end of the crank, with its handle where the nearest legs join it. */
function drawWheel(): Graphics {
    const out = CRANK_LENGTH * UNIT;
    return new Graphics()
        .circle(0, 0, out + 16).stroke({ color: darkBrass, width: 13 }).circle(0, 0, out + 16).stroke({ color: brass, width: 8 })
        .moveTo(-out - 14, 0).lineTo(out + 14, 0).moveTo(0, -out - 14).lineTo(0, out + 14).stroke({ color: darkBrass, width: 8 })
        .circle(0, 0, 13).fill(darkSteel).circle(0, 0, 5).fill(paleSteel)
        .circle(out, 0, 14).fill(red).stroke({ color: ink, width: 2.5 });
}

function drawSky(width: number, height: number, groundY: number): Graphics {
    return new Graphics()
        .rect(0, 0, width, height).fill(0xf2e9d5)
        .circle(width * 0.8, height * 0.2, 46).fill(0xf0c98a)
        .rect(0, groundY - 74, width, 74).fill(0x9cbfc0)
        .rect(0, groundY - 74, width, 3).fill(0x7ba5a8);
}

/** Draws two widths of far dunes, so that they can go by without an end. */
function drawDunes(width: number, groundY: number): Graphics {
    const dunes = new Graphics();
    for (let copy = 0; copy < 2; copy++) {
        const x = copy * width;
        dunes.moveTo(x, groundY).bezierCurveTo(x + width * 0.1, groundY - 60, x + width * 0.2, groundY - 66, x + width * 0.32, groundY).closePath();
        dunes.moveTo(x + width * 0.55, groundY).bezierCurveTo(x + width * 0.66, groundY - 40, x + width * 0.8, groundY - 92, x + width * 0.97, groundY).closePath();
    }
    return dunes.fill(0xd9c08a);
}

function drawSand(width: number, height: number, groundY: number): Graphics {
    return new Graphics().rect(0, groundY - 8, width, height - groundY + 8).fill(0xe3cb95).rect(0, groundY - 8, width, 3).fill(0xc9ae74);
}

/** Draws two widths of pebbles and shells, a little nearer than the feet. */
function drawPebbles(width: number, height: number, groundY: number): Graphics {
    const pebbles = new Graphics();
    const colours = [0xb79f6d, 0xf5e6c0, 0x9f8a63, 0xd9a47c];
    for (let i = 0; i < 44; i++) {
        // Places that look strewn, though the same every time
        const x = ((i * 0.618034) % 1) * width;
        const down = (i * 0.754878) % 1;
        const y = groundY + 18 + down * (height - groundY - 26);
        const size = 2 + down * 4 + (i % 3);
        for (let copy = 0; copy < 2; copy++) pebbles.ellipse(x + copy * width, y, size * 1.5, size * 0.7);
        pebbles.fill(colours[i % colours.length]);
    }
    return pebbles;
}
