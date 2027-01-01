import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { type CirclesModel, CURVE_POINTS } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CirclesViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag across the paper sketches a shape. */
    readonly model: CirclesModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the circles in brass, and what they draw in ink, which fades behind the pen until it comes round again. */
export function CirclesView({ model, width, height }: CirclesViewBindings): Container {
    const reach = Math.min(width, height) * 0.46;
    const ink = createLinesPicture({
        name: 'circles', lineCount: CURVE_POINTS, paths: { aCurve: model.curve }, hasRoundEnds: true, numbers: ['uReach', 'uRoundPart'], pairs: ['uMiddle'], place: PLACE_LINE,
    });
    ink.setNumber('uReach', reach);
    ink.setPair('uMiddle', width / 2, height / 2);
    const paper = new Graphics().rect(0, 0, width, height).fill(0xf4eee0);
    const machine = new Graphics();
    const sketch = new Graphics();
    const view = new Container({ children: [paper, ink.view, machine, sketch] });
    view.cursor = 'crosshair';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.startSketch((x - width / 2) / reach, (y - height / 2) / reach),
        onMoved: (x, y) => model.continueSketch((x - width / 2) / reach, (y - height / 2) / reach),
        onReleased: model.finishSketch,
    });
    let drawnVersion = model.version;
    let sketchDrawn = 0;
    setRefresh(view, () => {
        const isSketching = model.sketch.length > 0;
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            ink.resend('aCurve');
        }
        ink.setNumber('uRoundPart', model.roundPart);
        ink.apply();
        // The circles make way while the visitor draws
        ink.view.alpha = isSketching ? 0.2 : 1;
        machine.visible = !isSketching;
        if (!isSketching) drawMachine();
        if (model.sketch.length !== sketchDrawn) drawSketch();
    });
    return view;

    function drawMachine(): void {
        const { joints, radii, circleCount } = model;
        machine.clear();
        for (let i = 0; i < circleCount; i++) {
            const radius = radii[i] * reach;
            // The smallest ones are lost under the pen
            if (radius < 0.6) continue;
            machine.circle(width / 2 + joints[i * 2] * reach, height / 2 + joints[i * 2 + 1] * reach, radius);
        }
        machine.stroke({ color: 0xb08a4a, width: 1, alpha: 0.55 });
        machine.moveTo(width / 2 + joints[0] * reach, height / 2 + joints[1] * reach);
        for (let i = 1; i <= circleCount; i++) machine.lineTo(width / 2 + joints[i * 2] * reach, height / 2 + joints[i * 2 + 1] * reach);
        machine.stroke({ color: 0x6b5128, width: 1.6, join: 'round' });
        machine.circle(width / 2 + joints[circleCount * 2] * reach, height / 2 + joints[circleCount * 2 + 1] * reach, 4.5).fill(0xc4472e);
    }

    function drawSketch(): void {
        const points = model.sketch;
        sketchDrawn = points.length;
        sketch.clear();
        if (sketchDrawn < 4) return;
        sketch.moveTo(width / 2 + points[0] * reach, height / 2 + points[1] * reach);
        for (let at = 2; at < sketchDrawn; at += 2) sketch.lineTo(width / 2 + points[at] * reach, height / 2 + points[at + 1] * reach);
        sketch.stroke({ color: 0xc4472e, width: 3, cap: 'round', join: 'round' });
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = uMiddle + uReach * aCurveFrom;
    to = uMiddle + uReach * aCurveTo;
    // How long ago the pen passed here, as a share of a round
    float since = fract(uRoundPart - (line + 0.5) / ${CURVE_POINTS}.0);
    width = mix(3.6, 1.6, since);
    // Mixed with the paper's own colour, not see-through, so that the round ends don't show
    colour = vec4(mix(vec3(0.10, 0.17, 0.36), vec3(0.84, 0.83, 0.80), smoothstep(0.0, 1.0, since)), 1.0);
}
`;
