import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { LINES_PER_PEN, type TwoPensModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TwoPensViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag pulls the first pen aside. */
    readonly model: TwoPensModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws each pen's path in see-through ink, which gets darker where lines cross, and the pens themselves while they're drawing. */
export function TwoPensView({ model, width, height }: TwoPensViewBindings): Container {
    const reach = Math.min(width, height) * 0.45;
    const inks = model.paths.map((path, pen) => {
        const ink = createLinesPicture({
            name: 'two-pens', lineCount: LINES_PER_PEN, paths: { aPath: path }, numbers: ['uReach', 'uInk'], pairs: ['uMiddle'], triples: ['uColour'], place: PLACE_LINE,
        });
        ink.setNumber('uReach', reach);
        ink.setPair('uMiddle', width / 2, height / 2);
        ink.setTriple('uColour', INKS[pen]);
        ink.view.blendMode = 'multiply';
        return ink;
    });
    const nibs = INKS.map(([red, green, blue]) => new Graphics().circle(0, 0, 6).fill([red, green, blue]));
    const paper = new Graphics().rect(0, 0, width, height).fill(0xf6f1e4);
    const view = new Container({ children: [paper, ...inks.map((ink) => ink.view), ...nibs] });
    view.cursor = 'grab';
    const holdPenUnder = (x: number, y: number): void => model.holdPenAt((x - width / 2) / reach, (y - height / 2) / reach);
    listenToPointer({ target: view, onPressed: holdPenUnder, onMoved: holdPenUnder, onReleased: model.releasePen });
    let drawnVersion = model.version;
    setRefresh(view, () => {
        const { pens, version, drawnLines, arePensOut } = model;
        const isRedrawn = version !== drawnVersion;
        drawnVersion = version;
        for (let pen = 0; pen < inks.length; pen++) {
            const ink = inks[pen];
            if (isRedrawn) ink.resend('aPath');
            ink.setNumber('uInk', model.ink);
            ink.showLines(drawnLines);
            ink.apply();
            const nib = nibs[pen];
            nib.visible = arePensOut;
            nib.position.set(width / 2 + reach * pens[pen * 2], height / 2 + reach * pens[pen * 2 + 1]);
        }
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The two pens' inks: blue, and red. */
const INKS = [[0.09, 0.24, 0.48], [0.80, 0.27, 0.20]] as const;

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = uMiddle + uReach * aPathFrom;
    to = uMiddle + uReach * aPathTo;
    width = 0.8;
    colour = vec4(uColour, 0.78 * uInk);
}
`;
