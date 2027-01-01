import { Container, Graphics, Rectangle } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { MACHINE_COLOURS } from '../../shared';
import { BARREL_EDGE, BLADE_LENGTH, findKeyTop, FIRST_PIN, FULLY_IN, type LockModel, OPEN_TURN, PIN_COUNT, PIN_REST } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LockViewBindings {
    /** A fixed value. The view reads nearly all of it, and the visitor uses the keys on the picture. */
    readonly model: LockModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws the lock from the side, cut open, and beside it from the front, where
 * the barrel can be seen to turn. The four keys lie below. A press on one of
 * those tries it, a drag slides the one in the lock, and a press on the front
 * of the lock turns it.
 */
export function LockView({ model, width, height }: LockViewBindings): Container {
    const keys = model.keys.map(({ notches }, i) => drawKey(notches, KEY_COLOURS[i]));
    const lowerPins = model.lowerPins.map((length) => [darkBrass, darkRed].map((edge, i) => drawLowerPin(length, i === 0 ? brass : red, edge)));
    // Everything that turns with the barrel is drawn from its middle, so that it can be flattened as it turns away
    const holes = drawPinHoles();
    const barrel = new Container({ children: [holes, ...keys, ...lowerPins.flat()], position: { x: FACE_X, y: AXIS_Y } });
    const upperPins = model.lowerPins.map(() => [steel, red].map((colour, i) => drawUpperPin(colour, i === 0 ? darkSteel : darkRed)));
    const springs = new Graphics();
    const rack = model.keys.map(({ notches }, i) => lieInRack(drawKey(notches, KEY_COLOURS[i]), i));
    const hollows = model.keys.map(({ notches }, i) => lieInRack(drawKey(notches, [hollow, hollow]), i));
    const front = createFront();
    front.view.position.set(FRONT_X, AXIS_Y);
    const view = new Container({
        children: [drawBackground(width, height), drawBody(), barrel, springs, ...upperPins.flat(), drawEdge(), front.view, ...hollows, ...rack],
    });

    view.boundsArea = new Rectangle(0, 0, width, height);
    view.cursor = 'pointer';
    /** How far the key is from the pointer while it's held, in pixels. */
    let fromPointer: number | undefined;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            for (let i = 0; i < rack.length; i++) {
                const inX = (x - findRackX(i)) / (RACK_SCALE * UNIT);
                if (inX > -BOW_LENGTH && inX < BLADE_LENGTH + 0.3 && Math.abs(y - findRackY(i)) < RACK_GAP / 2) {
                    model.tryKey(i);
                    return;
                }
            }
            if (Math.abs(x - FRONT_X) < FRONT_HALF_WIDTH && Math.abs(y - AXIS_Y) < 190) {
                model.turnKey();
                return;
            }
            if (x > FRONT_X - FRONT_HALF_WIDTH || y > RACK_TOP) return;
            model.takeKey();
            fromPointer = model.keyIn * UNIT - x;
        },
        onMoved: (x) => {
            if (fromPointer !== undefined) model.slideKeyTo((x + fromPointer) / UNIT);
        },
        onReleased: () => {
            if (fromPointer !== undefined) model.letGo();
            fromPointer = undefined;
        },
    });

    setRefresh(view, () => {
        // As it turns, its height shrinks, seen from the side, until only the key's thin edge shows
        barrel.scale.y = Math.max(KEY_THICKNESS, Math.cos(model.turn));
        for (let i = 0; i < keys.length; i++) {
            const isIn = i === model.keyIndex;
            keys[i].visible = isIn;
            keys[i].x = (model.keyIn - FULLY_IN) * UNIT;
            rack[i].visible = !isIn;
        }
        const isTurned = model.turn > 0.1;
        springs.clear();
        let shown = 0;
        for (let i = 0; i < PIN_COUNT; i++) {
            const isLevel = model.isLevelAt(i);
            if (!isLevel) shown = i;
            const x = (FIRST_PIN + i) * UNIT;
            const top = isTurned ? BARREL_EDGE : model.pinHeights[i] + model.lowerPins[i];
            for (let look = 0; look < 2; look++) {
                const isLook = (look === 0) === isLevel;
                const lower = lowerPins[i][look];
                lower.visible = isLook;
                lower.position.set(x, (AXIS_HEIGHT - model.pinHeights[i]) * UNIT);
                const upper = upperPins[i][look];
                upper.visible = isLook;
                upper.position.set(FACE_X + x, AXIS_Y + (AXIS_HEIGHT - top) * UNIT);
            }
            drawSpring(springs, FACE_X + x, AXIS_Y + (AXIS_HEIGHT - top - UPPER_PIN) * UNIT);
        }
        springs.stroke({ color: darkSteel, width: 2.5, join: 'round' });
        front.show(model, shown);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface Front {
    readonly view: Container;
    /** Shows the barrel as it is, with the pin that's named. */
    readonly show: (model: LockModel, pin: number) => void;
}

const { paper, ink, faintInk, brass, darkBrass, steel, paleSteel, darkSteel, red } = MACHINE_COLOURS;
const darkRed = 0x8b2c1b;
const shell = 0xb9a67c;
const barrelFill = 0xdcc99b;
const hollow = 0xd3c39c;
/** Each key is a metal of its own: the fill, and its outline. */
const KEY_COLOURS: readonly (readonly [number, number])[] = [[0xb7c0ca, 0x5b6673], [0xe0b552, 0x8a6420], [0xc98258, 0x7a4426], [0x7f8f86, 0x3f4c46]];
/** How long one of the model's units is. */
const UNIT = 54;
const FACE_X = 492;
/** How high the middle of the barrel is, from the bottom of the key, and where that is in the picture. */
const AXIS_HEIGHT = 0.9;
const AXIS_Y = 330;
const BARREL_RADIUS = BARREL_EDGE - AXIS_HEIGHT;
const BODY_LENGTH = 7.35;
const UPPER_PIN = 1;
/** From the middle of the barrel up to where the springs stop, and to the top of the body. */
const SPRING_TOP = 4.05;
const BODY_TOP = 4.45;
const BODY_FOOT = 2;
const PIN_HALF = 0.27;
const BOW_LENGTH = 1.95;
/** How thick a key is, as a share of its height. */
const KEY_THICKNESS = 0.12;
const FRONT_X = 1002;
const FRONT_HALF_WIDTH = 92;
const RACK_SCALE = 0.86;
const RACK_TOP = 500;
const RACK_GAP = 112;

function findRackX(index: number): number {
    return index % 2 === 0 ? 142 : 672;
}

function findRackY(index: number): number {
    return RACK_TOP + 68 + (index >> 1) * RACK_GAP;
}

/** Puts a key in its place among the four. */
function lieInRack(key: Graphics, index: number): Graphics {
    key.scale.set(RACK_SCALE);
    key.position.set(findRackX(index), findRackY(index));
    return key;
}

function drawBackground(width: number, height: number): Graphics {
    const background = new Graphics().rect(0, 0, width, height).fill(paper).rect(0, RACK_TOP, width, height - RACK_TOP).fill(0xe6d9bb);
    return background.moveTo(0, RACK_TOP).lineTo(width, RACK_TOP).stroke({ color: faintInk, width: 2 });
}

/** Draws the body, cut open, with the five holes for the upper pins, and the barrel in it. */
function drawBody(): Graphics {
    const body = new Graphics();
    body.roundRect(FACE_X, AXIS_Y - BODY_TOP * UNIT, BODY_LENGTH * UNIT, (BODY_TOP + BODY_FOOT) * UNIT, 8).fill(shell).stroke({ color: ink, width: 2.5 });
    // Slanted lines, as a drawing shows metal that's cut through
    for (let i = 0; i < 24; i++) {
        const x = FACE_X + 8 + i * 17;
        if (x > FACE_X + BODY_LENGTH * UNIT - 14) break;
        body.moveTo(x, AXIS_Y + BODY_FOOT * UNIT - 5).lineTo(x + 12, AXIS_Y + BARREL_RADIUS * UNIT + 5);
        body.moveTo(x, AXIS_Y - SPRING_TOP * UNIT - 5).lineTo(x + 10, AXIS_Y - BODY_TOP * UNIT + 5);
    }
    body.stroke({ color: 0x8f7d55, width: 1.5 });
    for (let i = 0; i < PIN_COUNT; i++) {
        const x = FACE_X + (FIRST_PIN + i - PIN_HALF - 0.03) * UNIT;
        body.rect(x, AXIS_Y - SPRING_TOP * UNIT, (2 * PIN_HALF + 0.06) * UNIT, (SPRING_TOP - BARREL_RADIUS) * UNIT).fill(paper).stroke({ color: ink, width: 1.5 });
    }
    return body.rect(FACE_X - 12, AXIS_Y - BARREL_RADIUS * UNIT, (BODY_LENGTH + 0.05) * UNIT + 12, 2 * BARREL_RADIUS * UNIT).fill(barrelFill).stroke({ color: ink, width: 2 });
}

/** Draws the slot for the key, and the lower halves of the pins' holes, in the barrel. */
function drawPinHoles(): Graphics {
    const holes = new Graphics().rect(-12, (AXIS_HEIGHT - 1.62) * UNIT, BODY_LENGTH * UNIT - 10, 1.72 * UNIT).fill(0xb9a67c);
    for (let i = 0; i < PIN_COUNT; i++) holes.rect((FIRST_PIN + i - PIN_HALF - 0.03) * UNIT, -BARREL_RADIUS * UNIT, (2 * PIN_HALF + 0.06) * UNIT, (BARREL_EDGE - PIN_REST) * UNIT);
    return holes.fill(paper);
}

/** Draws the line that every pin's gap has to be level with. */
function drawEdge(): Graphics {
    const edge = new Graphics();
    const y = AXIS_Y - BARREL_RADIUS * UNIT;
    for (let x = FACE_X - 34; x < FACE_X + BODY_LENGTH * UNIT + 26; x += 14) edge.moveTo(x, y).lineTo(x + 8, y);
    return edge.stroke({ color: red, width: 2 });
}

/** Draws a key from the side, with the bow's end of the blade at (0, 0), level with the middle of the barrel. */
function drawKey(notches: readonly number[], [fill, edge]: readonly [number, number]): Graphics {
    const foot = AXIS_HEIGHT * UNIT;
    const key = new Graphics();
    const blade: number[] = [0, foot];
    for (let i = 0; i <= 140; i++) {
        const place = (i / 140) * BLADE_LENGTH;
        blade.push(place * UNIT, foot - findKeyTop(notches, place) * UNIT);
    }
    blade.push((BLADE_LENGTH + 0.12) * UNIT, foot - 0.2 * UNIT, BLADE_LENGTH * UNIT, foot);
    key.poly(blade).fill(fill).stroke({ color: edge, width: 2.5, join: 'round' });
    key.moveTo(4, foot - 0.24 * UNIT).lineTo((BLADE_LENGTH - 0.2) * UNIT, foot - 0.24 * UNIT).stroke({ color: edge, width: 2, alpha: 0.6 });
    const middleY = foot - 0.75 * UNIT;
    key.rect(-0.34 * UNIT, middleY - 0.95 * UNIT, 0.36 * UNIT, 1.9 * UNIT).fill(fill).stroke({ color: edge, width: 2.5 });
    key.circle(-1.12 * UNIT, middleY, 0.86 * UNIT).fill(fill).stroke({ color: edge, width: 2.5 });
    return key.circle(-1.4 * UNIT, middleY, 0.24 * UNIT).fill(paper).stroke({ color: edge, width: 2.5 });
}

/** Draws the lower part of a pin with its foot at (0, 0). */
function drawLowerPin(length: number, fill: number, edge: number): Graphics {
    const half = PIN_HALF * UNIT;
    return new Graphics().poly([0, 0, half, -half * 0.8, half, -length * UNIT + 1.5, -half, -length * UNIT + 1.5, -half, -half * 0.8]).fill(fill).stroke({ color: edge, width: 2, join: 'round' });
}

function drawUpperPin(fill: number, edge: number): Graphics {
    const half = PIN_HALF * UNIT;
    return new Graphics().rect(-half, -UPPER_PIN * UNIT, 2 * half, UPPER_PIN * UNIT - 1.5).fill(fill).stroke({ color: edge, width: 2 });
}

/** Adds a spring from the top of an upper pin to the top of its hole. */
function drawSpring(springs: Graphics, x: number, foot: number): void {
    const top = AXIS_Y - SPRING_TOP * UNIT;
    const coils = 9;
    springs.moveTo(x - PIN_HALF * UNIT * 0.8, foot);
    for (let i = 1; i <= coils; i++) springs.lineTo(x + (i % 2 === 0 ? -1 : 1) * PIN_HALF * UNIT * 0.8, foot + ((top - foot) * i) / coils);
}

/** Creates the lock as it's seen from the front, round the middle of its barrel, with the bolt below that the barrel draws back. */
function createFront(): Front {
    const radius = BARREL_RADIUS * UNIT;
    const boltY = 2.55 * UNIT;
    const body = new Graphics()
        .roundRect(-0.62 * UNIT, -BODY_TOP * UNIT, 1.24 * UNIT, 3.6 * UNIT, 8).fill(shell).stroke({ color: ink, width: 2.5 })
        .circle(0, 0, radius + 9).fill(shell).stroke({ color: ink, width: 2.5 })
        .rect(-0.62 * UNIT + 2, -BARREL_RADIUS * UNIT - 14, 1.24 * UNIT - 4, 20).fill(shell)
        .rect((-PIN_HALF - 0.03) * UNIT, -SPRING_TOP * UNIT, (2 * PIN_HALF + 0.06) * UNIT, (SPRING_TOP - BARREL_RADIUS) * UNIT + 4).fill(paper).stroke({ color: ink, width: 1.5 });
    const barrel = new Graphics().circle(0, 0, radius).fill(barrelFill).stroke({ color: ink, width: 2.5 })
        .rect((-PIN_HALF - 0.03) * UNIT, -radius + 1, (2 * PIN_HALF + 0.06) * UNIT, radius - 4).fill(paper)
        .roundRect(-6, (AXIS_HEIGHT - 1.55) * UNIT, 12, 1.6 * UNIT, 3).fill(ink);
    const key = new Graphics();
    const lower = new Graphics();
    const turning = new Container({ children: [barrel, key, lower] });
    const upper = new Graphics();
    const spring = new Graphics();
    const plate = new Graphics().rect(56, boltY - 26, 14, 52).fill(darkSteel).rect(-88, boltY + 17, 130, 5).fill(faintInk);
    const bolt = new Graphics().roundRect(-78, boltY - 15, 146, 30, 4).fill(steel).stroke({ color: darkSteel, width: 2.5 }).rect(-70, boltY - 9, 120, 5).fill(paleSteel);
    return {
        view: new Container({ children: [plate, bolt, body, spring, upper, turning] }),
        show(model, pin) {
            const half = PIN_HALF * UNIT;
            const isLevel = model.isLevelAt(pin);
            const foot = model.pinHeights[pin];
            const lowerTop = foot + model.lowerPins[pin];
            const top = model.turn > 0.1 ? BARREL_EDGE : lowerTop;
            turning.rotation = model.turn;
            const isKeyIn = model.keyIn > FIRST_PIN;
            key.clear();
            if (isKeyIn) key.roundRect(-5, (AXIS_HEIGHT - foot) * UNIT, 10, foot * UNIT, 2).fill(KEY_COLOURS[model.keyIndex][0]);
            lower.clear().poly([0, (AXIS_HEIGHT - foot) * UNIT, half, (AXIS_HEIGHT - foot) * UNIT - half * 0.8, half, (AXIS_HEIGHT - lowerTop) * UNIT + 1.5, -half, (AXIS_HEIGHT - lowerTop) * UNIT + 1.5, -half, (AXIS_HEIGHT - foot) * UNIT - half * 0.8]);
            lower.fill(isLevel ? brass : red).stroke({ color: isLevel ? darkBrass : darkRed, width: 2, join: 'round' });
            upper.clear().rect(-half, (AXIS_HEIGHT - top - UPPER_PIN) * UNIT, 2 * half, UPPER_PIN * UNIT - 1.5).fill(isLevel ? steel : red).stroke({ color: isLevel ? darkSteel : darkRed, width: 2 });
            spring.clear();
            const springFoot = (AXIS_HEIGHT - top - UPPER_PIN) * UNIT;
            spring.moveTo(-half * 0.8, springFoot);
            for (let i = 1; i <= 9; i++) spring.lineTo((i % 2 === 0 ? -1 : 1) * half * 0.8, springFoot + ((-SPRING_TOP * UNIT - springFoot) * i) / 9);
            spring.stroke({ color: darkSteel, width: 2.5, join: 'round' });
            bolt.x = -(model.turn / OPEN_TURN) * 24;
        },
    };
}
