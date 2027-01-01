import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createCanvasPicture, createLinesPicture, HASH_SHADER } from '../../shared';
import { DOT_PAINTS } from '../data';
import { DOT_COUNT, type DotsModel, TOUCH_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface DotsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch scatters the dots. */
    readonly model: DotsModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the dots. The GPU moves those that a touch has scattered. */
export function DotsView({ model, width, height }: DotsViewBindings): Container {
    const canvas = createCanvasPicture({ width, height });
    canvas.setColour(CANVAS_COLOUR);
    const dots = createLinesPicture({
        name: 'dots', lineCount: DOT_COUNT, hasRoundEnds: true, spots: { aHome: model.places }, facts: { aPaint: model.paints },
        numbers: ['uHeight', 'uShown', 'uStrength', 'uDotSize'], tripleLists: { uPaints: DOT_PAINTS.length, uTouches: TOUCH_COUNT }, place: PLACE,
    });
    dots.setTripleList('uPaints', Float32Array.from(DOT_PAINTS.flatMap((paint) => [((paint >> 16) & 255) / 255, ((paint >> 8) & 255) / 255, (paint & 255) / 255])));
    dots.setNumber('uHeight', height);
    const view = new Container({ children: [canvas.view, dots.view] });
    view.cursor = 'pointer';
    let lastX = 0;
    let lastY = 0;
    listenToPointer({ target: view, onPressed: scatter, onMoved: (x, y) => {
        if (Math.hypot(x - lastX, y - lastY) > 0.09 * height) scatter(x, y);
    } });
    let drawnShownCount = 0;
    setRefresh(view, () => {
        const { shownCount, strength, dotSize, touches } = model;
        // A new canvas starts from fewer dots than the last one ended with, and its dots are new
        if (shownCount < drawnShownCount) {
            dots.resend('aHome');
            dots.resend('aPaint');
        }
        drawnShownCount = shownCount;
        dots.showLines(Math.ceil(shownCount));
        dots.setNumber('uShown', shownCount >= DOT_COUNT ? DOT_COUNT + GROWING_COUNT : shownCount);
        dots.setNumber('uStrength', strength);
        dots.setNumber('uDotSize', dotSize);
        dots.setTripleList('uTouches', touches);
        dots.apply();
    });
    return view;

    function scatter(x: number, y: number): void {
        lastX = x;
        lastY = y;
        model.scatter(x / height, y / height);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const CANVAS_COLOUR = 0xe9dcc0;
/** How many dots are growing at once. */
const GROWING_COUNT = 60;

const PLACE = `${HASH_SHADER}
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    vec2 home = aHome;
    float uneven = hash(vec2(line, 0.0));
    float turn = 6.2832 * fract(uneven * 57.0);
    for (int i = 0; i < ${TOUCH_COUNT}; i++) {
        vec3 touch = uTouches[i];
        vec2 away = aHome - touch.xy;
        float near = exp(-dot(away, away) / 0.022);
        // Mostly straight out, and a little of each dot's own way
        home += touch.z * near * (away * (0.3 + 1.1 * fract(uneven * 23.0)) + 0.13 * uneven * vec2(cos(turn), sin(turn)));
    }
    float grown = clamp((uShown - line) / ${GROWING_COUNT}.0, 0.0, 1.0);
    from = home * uHeight;
    to = from;
    width = uHeight * 0.0118 * uDotSize * (0.84 + 0.32 * uneven) * grown;
    vec3 paint = uPaints[int(aPaint + 0.5)];
    colour = vec4(paint * (0.95 + 0.09 * fract(uneven * 91.0)), uStrength);
}
`;
