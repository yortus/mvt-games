import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { MACHINE_COLOURS } from '../../shared';
import { type ClockModel, RELEASE_ANGLE, SLIDE, TOOTH_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ClockViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag holds the pendulum. */
    readonly model: ClockModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the wheel in front of a dial of sixty seconds, with the anchor over it, and the pendulum hanging behind them both. */
export function ClockView({ model, width, height }: ClockViewBindings): Container {
    const middleX = width / 2;
    const rod = new Graphics().rect(-5, 0, 10, ONE_METRE).fill(brown).rect(-5, 0, 3, ONE_METRE).fill(paleBrown);
    const bob = drawBob();
    const pendulum = new Container({ children: [rod, bob], position: { x: middleX, y: PIVOT_Y } });
    const wheel = drawWheel();
    wheel.position.set(middleX, WHEEL_Y);
    const hand = drawHand();
    hand.position.set(middleX, WHEEL_Y);
    const anchor = drawAnchor();
    anchor.position.set(middleX, PIVOT_Y);
    const view = new Container({ children: [drawDial(width, height), pendulum, wheel, hand, anchor] });

    view.boundsArea = new Rectangle(0, 0, width, height);
    view.cursor = 'pointer';
    /** How far the pendulum is from the pointer, as angles round the pivot, while it's held. */
    let fromPointer: number | undefined;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            const pointer = findAngle(x, y);
            const out = Math.hypot(x - middleX, y - PIVOT_Y);
            // Only the pendulum can be held, with a little room each side of it for a finger
            if (y < PIVOT_Y || Math.abs(Math.sin(pointer - model.angle)) * out > GRAB_WIDTH || out > model.length * ONE_METRE + GRAB_WIDTH) return;
            fromPointer = model.angle - pointer;
            model.holdAt(model.angle);
        },
        onMoved: (x, y) => {
            if (fromPointer !== undefined) model.holdAt(findAngle(x, y) + fromPointer);
        },
        onReleased: () => {
            if (fromPointer !== undefined) model.letGo();
            fromPointer = undefined;
        },
    });
    setRefresh(view, () => {
        // A swing to the right turns the pendulum anticlockwise
        pendulum.rotation = -model.angle;
        anchor.rotation = -model.angle;
        rod.scale.y = model.length;
        bob.y = model.length * ONE_METRE;
        wheel.rotation = model.wheelAngle;
        hand.rotation = model.wheelAngle;
    });
    return view;

    function findAngle(x: number, y: number): number {
        return Math.atan2(x - middleX, y - PIVOT_Y);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const { paper, ink, faintInk, brass, darkBrass, paleBrass, steel, paleSteel, darkSteel } = MACHINE_COLOURS;
const brown = 0x7a4f2f;
const paleBrown = 0x9c6a42;
const WHEEL_RADIUS = 158;
const WHEEL_Y = 316;
/** Each arm of the anchor meets the wheel an eighth of a turn from its top, at a right angle. So the pivot is this far up. */
const PIVOT_Y = WHEEL_Y - WHEEL_RADIUS * Math.SQRT2;
const DIAL_RADIUS = 258;
/** How long a metre is in the picture. */
const ONE_METRE = 700;
const BOB_RADIUS = 58;
const GRAB_WIDTH = 74;
const TOOTH = (2 * Math.PI) / TOOTH_COUNT;
/** How far a tooth is from the top of the wheel, clockwise, as it first meets the end of the left arm. */
const FIRST_TOOTH = -Math.PI / 4 - SLIDE / 2;
/** How far across an arm's end is: as far as a tooth goes while it slides over it. */
const ARM_THICKNESS = SLIDE * WHEEL_RADIUS;

function drawDial(width: number, height: number): Container {
    const x = width / 2;
    const marks = new Graphics().rect(0, 0, width, height).fill(paper).circle(x, WHEEL_Y, DIAL_RADIUS + 26).fill(0xfaf5e8).stroke({ color: ink, width: 3 });
    marks.circle(x, WHEEL_Y, DIAL_RADIUS).stroke({ color: faintInk, width: 1.5 });
    const dial = new Container();
    dial.addChild(marks);
    for (let second = 0; second < 60; second++) {
        const angle = (second / 60) * 2 * Math.PI;
        const isFifth = second % 5 === 0;
        const inner = DIAL_RADIUS - (isFifth ? 16 : 8);
        marks.moveTo(x + Math.sin(angle) * inner, WHEEL_Y - Math.cos(angle) * inner).lineTo(x + Math.sin(angle) * DIAL_RADIUS, WHEEL_Y - Math.cos(angle) * DIAL_RADIUS);
        marks.stroke({ color: ink, width: isFifth ? 4 : 1.8 });
        if (!isFifth) continue;
        const label = new Text({ text: String(second === 0 ? 60 : second), style: { fontFamily: 'Georgia, serif', fontSize: 19, fill: ink }, anchor: 0.5 });
        label.position.set(x + Math.sin(angle) * (DIAL_RADIUS + 13), WHEEL_Y - Math.cos(angle) * (DIAL_RADIUS + 13));
        dial.addChild(label);
    }
    // The way that the pendulum swings, at the length that beats seconds
    const swing = 0.2;
    const bobOut = ONE_METRE + BOB_RADIUS + 14;
    marks.moveTo(x + Math.sin(swing) * bobOut, PIVOT_Y + Math.cos(swing) * bobOut).arc(x, PIVOT_Y, bobOut, Math.PI / 2 - swing, Math.PI / 2 + swing).stroke({ color: faintInk, width: 1.5 });
    for (let i = -4; i <= 4; i++) {
        const angle = (i / 4) * swing;
        const long = i % 4 === 0 ? 14 : 8;
        marks.moveTo(x + Math.sin(angle) * bobOut, PIVOT_Y + Math.cos(angle) * bobOut);
        marks.lineTo(x + Math.sin(angle) * (bobOut + long), PIVOT_Y + Math.cos(angle) * (bobOut + long)).stroke({ color: faintInk, width: 1.5 });
    }
    return dial;
}

function drawBob(): Graphics {
    return new Graphics()
        .circle(0, 0, BOB_RADIUS).fill(darkBrass)
        .circle(0, 0, BOB_RADIUS - 4).fill(brass)
        .circle(0, 0, BOB_RADIUS - 16).stroke({ color: darkBrass, width: 2 })
        .ellipse(-18, -22, 20, 13).fill({ color: paleBrass, alpha: 0.8 })
        .rect(-7, BOB_RADIUS - 2, 14, 12).fill(darkSteel);
}

/** Draws the wheel, turned so that a tooth is about to slide over the end of the left arm. Its teeth lean the way it turns. */
function drawWheel(): Graphics {
    const wheel = new Graphics();
    const outline: number[] = [];
    const addPoint = (angle: number, radius: number): void => {
        outline.push(Math.sin(angle) * radius, -Math.cos(angle) * radius);
    };
    for (let i = 0; i < TOOTH_COUNT; i++) {
        const tip = FIRST_TOOTH + i * TOOTH;
        addPoint(tip - TOOTH * 0.62, WHEEL_RADIUS * 0.865);
        addPoint(tip - TOOTH * 0.07, WHEEL_RADIUS);
        addPoint(tip, WHEEL_RADIUS);
        addPoint(tip - TOOTH * 0.13, WHEEL_RADIUS * 0.865);
    }
    wheel.poly(outline).fill(brass);
    // Four gaps between the spokes
    const gaps: number[][] = [];
    for (let i = 0; i < 4; i++) {
        const from = (i * Math.PI) / 2 + 0.13;
        const to = ((i + 1) * Math.PI) / 2 - 0.13;
        const inner = WHEEL_RADIUS * 0.2;
        const outer = WHEEL_RADIUS * 0.76;
        const gap: number[] = [];
        for (let step = 0; step <= 16; step++) gap.push(Math.cos(from + ((to - from) * step) / 16) * outer, Math.sin(from + ((to - from) * step) / 16) * outer);
        gap.push(Math.cos((from + to) / 2) * inner * 1.3, Math.sin((from + to) / 2) * inner * 1.3);
        gaps.push(gap);
        wheel.poly(gap).cut();
    }
    for (const line of [outline, ...gaps]) wheel.poly(line);
    return wheel.stroke({ color: darkBrass, width: 1.5 });
}

function drawHand(): Graphics {
    return new Graphics()
        .poly([-4, 40, -1.5, -DIAL_RADIUS + 14, 1.5, -DIAL_RADIUS + 14, 4, 40]).fill(ink)
        .circle(0, 40, 9).fill(ink)
        .circle(0, 0, 13).fill(darkSteel).circle(0, 0, 5).fill(paleSteel);
}

/**
 * Draws the anchor as it is with the pendulum straight down. The sides of its
 * arms are parts of circles round the pivot, so a tooth that rests on one
 * doesn't move as the arm goes by.
 */
function drawAnchor(): Graphics {
    const anchor = new Graphics();
    const inner = WHEEL_RADIUS - ARM_THICKNESS / 2;
    const outer = WHEEL_RADIUS + ARM_THICKNESS / 2;
    for (const side of [-1, 1]) {
        // Angles from straight down. A tooth meets one corner of the arm's end, and leaves by the other
        const outerEnd = Math.PI / 4 + RELEASE_ANGLE;
        const innerEnd = Math.PI / 4 - RELEASE_ANGLE;
        const back = Math.PI / 4 + 0.44;
        const arm: number[] = [];
        const addPoint = (angle: number, out: number): void => {
            arm.push(side * Math.sin(angle) * out, Math.cos(angle) * out);
        };
        const first = side < 0 ? outerEnd : innerEnd;
        const last = side < 0 ? innerEnd : outerEnd;
        for (let i = 0; i <= 10; i++) addPoint(back + ((first - back) * i) / 10, outer);
        for (let i = 0; i <= 10; i++) addPoint(last + ((back - last) * i) / 10, inner);
        anchor.poly(arm).fill(steel).stroke({ color: darkSteel, width: 1.5 });
        // From the pivot out to the arm
        const armX = side * Math.sin(back) * WHEEL_RADIUS;
        const armY = Math.cos(back) * WHEEL_RADIUS;
        anchor.moveTo(0, 0).quadraticCurveTo(armX * 0.6, -14, armX, armY).stroke({ color: darkSteel, width: 25, cap: 'round' });
        anchor.moveTo(0, 0).quadraticCurveTo(armX * 0.6, -14, armX, armY).stroke({ color: steel, width: 22, cap: 'round' });
    }
    return anchor.circle(0, 0, 24).fill(steel).stroke({ color: darkSteel, width: 1.5 }).circle(0, 0, 8).fill(paleSteel).stroke({ color: darkSteel, width: 1.5 });
}
