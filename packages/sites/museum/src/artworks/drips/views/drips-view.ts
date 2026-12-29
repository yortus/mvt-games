import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createCanvasPicture, createLinesPicture } from '../../shared';
import { ENAMELS, RAW_CANVAS } from '../data';
import { type DripsModel, LINE_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface DripsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag takes hold of the can. */
    readonly model: DripsModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the canvas from above, with the paint on it, and the can over it while it pours. */
export function DripsView({ model, width, height }: DripsViewBindings): Container {
    const canvas = createCanvasPicture({ width, height });
    canvas.setColour(RAW_CANVAS);
    const lines = createLinesPicture({
        name: 'drips', lineCount: LINE_COUNT, hasRoundEnds: true, isGlossy: true,
        spots: { aStart: model.starts, aEnd: model.ends }, facts: { aWidth: model.widths, aPaint: model.paints },
        numbers: ['uHeight', 'uStrength'], tripleLists: { uPaints: ENAMELS.length }, place: PLACE,
    });
    lines.setNumber('uHeight', height);
    lines.setTripleList('uPaints', Float32Array.from(ENAMELS.flatMap((paint) => [((paint >> 16) & 255) / 255, ((paint >> 8) & 255) / 255, (paint & 255) / 255])));
    const size = 0.034 * height;
    const shadow = new Graphics({ alpha: 0.22 }).circle(0, 0, size * 1.25).fill(0x000000);
    const rim = new Graphics().circle(0, 0, size).fill(0x7f858a).circle(-size * 0.06, -size * 0.06, size * 0.90).fill(0xc9ced1);
    const paint = new Graphics().circle(0, 0, size * 0.78).fill(0xffffff);
    const can = new Container({ children: [rim, paint] });
    const view = new Container({ children: [canvas.view, lines.view, shadow, can] });
    view.cursor = 'grab';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.takeCan(x / height, y / height),
        onMoved: (x, y) => model.moveCan(x / height, y / height),
        onReleased: model.releaseCan,
    });
    let drawnCount = -1;
    let drawnCanvas = -1;
    setRefresh(view, () => {
        const { lineCount, canvasCount, strength, canX, canY, canPaint, isPouring } = model;
        if (lineCount !== drawnCount || canvasCount !== drawnCanvas) {
            lines.resend('aStart');
            lines.resend('aEnd');
            lines.resend('aWidth');
            lines.resend('aPaint');
            lines.showLines(lineCount);
            drawnCount = lineCount;
            drawnCanvas = canvasCount;
        }
        lines.setNumber('uStrength', strength);
        lines.apply();
        // The can hangs above the canvas, so we see it up and to the left of where its paint lands, and its shadow the other way
        can.visible = shadow.visible = isPouring;
        can.position.set(canX * height - size * 0.7, canY * height - size * 1.5);
        shadow.position.set(canX * height + size * 1.1, canY * height + size * 1.5);
        paint.tint = ENAMELS[canPaint];
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLACE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = aStart * uHeight;
    to = aEnd * uHeight;
    width = aWidth * uHeight;
    colour = vec4(uPaints[int(aPaint + 0.5)], uStrength);
}
`;
