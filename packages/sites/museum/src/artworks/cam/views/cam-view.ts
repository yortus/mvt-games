import { Container, Graphics, Rectangle } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { MACHINE_COLOURS } from '../../shared';
import { type CamModel, CLOSEST_IN, EDGE_POINTS, FURTHEST_OUT, ROLLER_RADIUS, STEP, STEPS_KEPT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CamViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag reshapes the cam. */
    readonly model: CamModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws the cam at the bottom left, with its rod going up from it to a wooden
 * bird, whose wings it works. An arm on the rod holds a pen against a strip
 * of paper that runs past as the cam turns, so the pen draws the cam's shape
 * as a line.
 */
export function CamView({ model, width, height }: CamViewBindings): Container {
    const cam = new Graphics();
    cam.position.set(CAM_X, CAM_Y);
    const axle = new Graphics().circle(0, 0, 13).fill(darkSteel).circle(0, 0, 5).fill(paleSteel);
    axle.position.set(CAM_X, CAM_Y);
    const rod = drawRod();
    rod.x = CAM_X;
    const line = new Graphics();
    const wings = [-1, 1].map((side) => drawWing(side));
    const links = new Graphics();
    const view = new Container({ children: [drawBackground(width, height), line, cam, axle, rod, links, ...wings, drawBody()] });

    view.boundsArea = new Rectangle(0, 0, width, height);
    view.cursor = 'pointer';
    let isPulling = false;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            // A press has to be on the cam, or near its edge
            isPulling = Math.hypot(x - CAM_X, y - CAM_Y) < (FURTHEST_OUT + 0.15) * UNIT;
            if (!isPulling) return;
            model.isHeld = true;
            pull(x, y);
        },
        onMoved: (x, y) => {
            if (isPulling) pull(x, y);
        },
        onReleased: () => {
            if (isPulling) model.isHeld = false;
            isPulling = false;
        },
    });

    let drawnVersion = -1;
    const outline = Array.from({ length: EDGE_POINTS * 2 }, () => 0);
    setRefresh(view, () => {
        if (drawnVersion !== model.edgeVersion) {
            drawnVersion = model.edgeVersion;
            drawCam(cam, model.edge, outline);
        }
        // The model's angles go anticlockwise
        cam.rotation = -model.turn;
        const rollerY = CAM_Y - model.rodHeight * UNIT;
        rod.y = rollerY;
        const lift = (model.rodHeight - LOWEST) / (HIGHEST - LOWEST);
        const jointY = rollerY - ROD_LENGTH;
        links.clear();
        for (let i = 0; i < wings.length; i++) {
            const side = i === 0 ? -1 : 1;
            const wing = wings[i];
            // The rod pushes the root of each wing up, so its tip goes down
            const angle = LOWEST_WING + (HIGHEST_WING - LOWEST_WING) * (1 - lift);
            wing.rotation = -side * angle;
            const rootX = CAM_X + side * (SHOULDER_X - Math.cos(angle) * ROOT_LENGTH);
            const rootY = SHOULDER_Y + Math.sin(angle) * ROOT_LENGTH;
            links.moveTo(CAM_X, jointY).lineTo(rootX, rootY);
        }
        links.stroke({ color: darkSteel, width: 5, cap: 'round' });
        links.circle(CAM_X, jointY, 6).fill(paleSteel).stroke({ color: darkSteel, width: 2 });
        drawLine();
    });
    return view;

    function pull(x: number, y: number): void {
        model.pullEdgeTo((x - CAM_X) / UNIT, (CAM_Y - y) / UNIT);
    }

    /** Draws what the pen has drawn, from the pen to where the paper goes out of the picture. */
    function drawLine(): void {
        line.clear();
        line.moveTo(PEN_X, findPenY(model.rodHeight));
        for (let i = 0; i < STEPS_KEPT; i++) {
            const x = PEN_X + (i + model.shareOfStep) * STEP * PAPER_PER_RADIAN;
            if (x > width) break;
            line.lineTo(x, findPenY(model.rodHeightBefore(i)));
        }
        line.stroke({ color: blue, width: 4, join: 'round' });
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const { paper, paperLine, ink, faintInk, brass, darkBrass, paleBrass, steel, paleSteel, darkSteel, red, blue } = MACHINE_COLOURS;
const CAM_X = 262;
const CAM_Y = 560;
/** How long one of the model's units is. */
const UNIT = 162;
const LOWEST = CLOSEST_IN + ROLLER_RADIUS;
const HIGHEST = FURTHEST_OUT + ROLLER_RADIUS;
/** From the roller up to the joint under the wings, and up to the arm that holds the pen. */
const ROD_LENGTH = 205;
const ARM_UP = 78;
const PEN_X = 520;
const PAPER_TOP = CAM_Y - HIGHEST * UNIT - ARM_UP - 34;
const PAPER_FOOT = CAM_Y - LOWEST * UNIT - ARM_UP + 34;
const PAPER_PER_RADIAN = 46;
/** Where the wings are hinged, out from the middle, and how far the rod's end of each one is from its hinge. */
const SHOULDER_X = 46;
const SHOULDER_Y = 176;
const ROOT_LENGTH = 34;
const LOWEST_WING = -0.62;
const HIGHEST_WING = 0.72;

function findPenY(rodHeight: number): number {
    return CAM_Y - rodHeight * UNIT - ARM_UP;
}

function drawBackground(width: number, height: number): Graphics {
    const background = new Graphics().rect(0, 0, width, height).fill(paper);
    // The strip of paper, on its two rollers' rails
    background.rect(PEN_X - 26, PAPER_TOP, width, PAPER_FOOT - PAPER_TOP).fill(0xfdfaf1).stroke({ color: faintInk, width: 2 });
    for (let i = 1; i < 6; i++) {
        const y = PAPER_TOP + ((PAPER_FOOT - PAPER_TOP) * i) / 6;
        background.moveTo(PEN_X - 26, y).lineTo(width, y);
    }
    background.stroke({ color: paperLine, width: 1.5 });
    // The frame: a post with the cam's bearing, and two guides that keep the rod upright
    background.poly([CAM_X - 26, CAM_Y, CAM_X + 26, CAM_Y, CAM_X + 74, height - 26, CAM_X - 74, height - 26]).fill(0xcfc3a6).stroke({ color: ink, width: 2.5 });
    background.circle(CAM_X, CAM_Y, FURTHEST_OUT * UNIT).stroke({ color: faintInk, width: 1.5, alpha: 0.6 });
    const railY = PAPER_TOP - 18;
    background.moveTo(CAM_X + 25, railY).lineTo(PEN_X - 26, railY).stroke({ color: darkSteel, width: 5 });
    background.moveTo(CAM_X - 25, railY).lineTo(40, railY).lineTo(40, height - 24).lineTo(CAM_X, height - 24).stroke({ color: darkSteel, width: 5, join: 'round' });
    background.rect(28, height - 30, 430, 12).fill(ink);
    for (const side of [-1, 1]) background.rect(CAM_X + side * 17 - 8, railY - 16, 16, 32).fill(steel).stroke({ color: darkSteel, width: 2 });
    return background.rect(PEN_X - 34, PAPER_TOP - 34, 16, PAPER_FOOT - PAPER_TOP + 68).fill(steel).stroke({ color: darkSteel, width: 2 });
}

function drawCam(target: Graphics, edge: Readonly<Float64Array>, outline: number[]): void {
    for (let i = 0; i < EDGE_POINTS; i++) {
        const angle = (i / EDGE_POINTS) * 2 * Math.PI;
        outline[i * 2] = Math.cos(angle) * edge[i] * UNIT;
        outline[i * 2 + 1] = -Math.sin(angle) * edge[i] * UNIT;
    }
    target.clear().poly(outline).fill(brass).stroke({ color: darkBrass, width: 4, join: 'round' });
    // Holes through it, which show that it turns
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * 2 * Math.PI + 0.5;
        target.circle(Math.cos(angle) * 31, Math.sin(angle) * 31, 9).fill(paper).stroke({ color: darkBrass, width: 2 });
    }
}

/** Draws the rod, with its roller at (0, 0), and the arm that holds the pen. */
function drawRod(): Graphics {
    const penX = PEN_X - CAM_X;
    return new Graphics()
        .rect(-7, -ROD_LENGTH, 14, ROD_LENGTH).fill(steel).stroke({ color: darkSteel, width: 2 })
        .rect(0, -ARM_UP - 5, penX - 26, 10).fill(steel).stroke({ color: darkSteel, width: 2 })
        .poly([penX - 30, -ARM_UP - 9, penX - 12, -ARM_UP - 9, penX, -ARM_UP, penX - 12, -ARM_UP + 9, penX - 30, -ARM_UP + 9]).fill(red)
        .circle(0, 0, ROLLER_RADIUS * UNIT).fill(paleSteel).stroke({ color: darkSteel, width: 3 })
        .circle(0, 0, 4).fill(darkSteel);
}

/** Draws a wing with its hinge at (0, 0). It reaches out to its own side, and its root reaches in toward the rod. */
function drawWing(side: number): Graphics {
    const wing = new Graphics();
    wing.moveTo(-side * ROOT_LENGTH, 0).lineTo(0, 0).stroke({ color: darkSteel, width: 9, cap: 'round' });
    // Three layers of feathers, from the longest
    const layers = [{ reach: 1, drop: 74, colour: red }, { reach: 0.8, drop: 54, colour: 0xe08a4a }, { reach: 0.56, drop: 34, colour: paleBrass }];
    for (const { reach, drop, colour } of layers) {
        const tip = 196 * reach;
        wing.moveTo(0, -15).bezierCurveTo(side * tip * 0.35, -46 * reach, side * tip * 0.8, -40 * reach, side * tip, -4);
        const feathers = 5;
        for (let i = 0; i < feathers; i++) {
            const from = 1 - i / feathers;
            const to = 1 - (i + 1) / feathers;
            const middle = (from + to) / 2;
            wing.quadraticCurveTo(side * tip * middle, drop * (0.55 + 0.75 * Math.sin(middle * 2.6)), side * tip * to, i === feathers - 1 ? 16 : drop * 0.42);
        }
        wing.closePath().fill(colour).stroke({ color: ink, width: 2, join: 'round' });
    }
    wing.circle(0, 0, 7).fill(paleSteel).stroke({ color: darkSteel, width: 2 });
    wing.position.set(CAM_X + side * SHOULDER_X, SHOULDER_Y);
    return wing;
}

/** Draws the bird from the front. */
function drawBody(): Graphics {
    return new Graphics()
        .ellipse(CAM_X, SHOULDER_Y - 10, 40, 58).fill(0xe08a4a).stroke({ color: ink, width: 2.5 })
        .ellipse(CAM_X, SHOULDER_Y + 4, 24, 36).fill(paleBrass)
        .circle(CAM_X, SHOULDER_Y - 80, 33).fill(red).stroke({ color: ink, width: 2.5 })
        .poly([CAM_X - 9, SHOULDER_Y - 78, CAM_X + 9, SHOULDER_Y - 78, CAM_X, SHOULDER_Y - 54]).fill(brass).stroke({ color: ink, width: 2, join: 'round' })
        .circle(CAM_X - 14, SHOULDER_Y - 88, 7).fill(0xfdfaf1).circle(CAM_X + 14, SHOULDER_Y - 88, 7).fill(0xfdfaf1)
        .circle(CAM_X - 13, SHOULDER_Y - 87, 3.5).fill(ink).circle(CAM_X + 13, SHOULDER_Y - 87, 3.5).fill(ink)
        .poly([CAM_X - 12, SHOULDER_Y - 110, CAM_X - 16, SHOULDER_Y - 134, CAM_X - 3, SHOULDER_Y - 118, CAM_X, SHOULDER_Y - 142, CAM_X + 4, SHOULDER_Y - 118, CAM_X + 16, SHOULDER_Y - 134, CAM_X + 12, SHOULDER_Y - 110])
        .fill(brass).stroke({ color: ink, width: 2, join: 'round' });
}
