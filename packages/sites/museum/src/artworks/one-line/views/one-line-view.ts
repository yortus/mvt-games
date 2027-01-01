import { Container, Graphics } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { MAX_POINTS, type OneLineModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface OneLineViewBindings {
    /** A fixed value. The view reads nearly all of it. */
    readonly model: OneLineModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the line, with its colour changing from one end to the other, and lights that run along it. */
export function OneLineView({ model, width, height }: OneLineViewBindings): Container {
    const side = Math.min(width, height) * 0.92;
    const line = createLinesPicture({
        name: 'one-line',
        lineCount: MAX_POINTS - 1,
        paths: { aBefore: model.before, aAfter: model.after },
        hasRoundEnds: true,
        numbers: ['uFoldPart', 'uLines', 'uSide', 'uWidth', 'uLight'],
        pairs: ['uCorner'],
        place: PLACE_LINE,
    });
    line.setNumber('uSide', side);
    line.setPair('uCorner', (width - side) / 2, (height - side) / 2);
    const ground = new Graphics().rect(0, 0, width, height).fill(0x10131f);
    const view = new Container({ children: [ground, line.view] });
    let drawnVersion = model.version;
    setRefresh(view, () => {
        const { folds, thickness, foldPart, pointCount, lightPlace, version } = model;
        if (version !== drawnVersion) {
            drawnVersion = version;
            line.resend('aBefore');
            line.resend('aAfter');
        }
        line.showLines(pointCount - 1);
        line.setNumber('uFoldPart', foldPart);
        line.setNumber('uLines', pointCount - 1);
        // As a share of the gap between one pass of the line and the next
        line.setNumber('uWidth', (thickness * side) / 2 ** folds);
        line.setNumber('uLight', lightPlace);
        line.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = uCorner + uSide * mix(aBeforeFrom, aAfterFrom, uFoldPart);
    to = uCorner + uSide * mix(aBeforeTo, aAfterTo, uFoldPart);
    width = max(uWidth, 1.0);
    float along = (line + end) / uLines;
    vec3 paint = 0.58 + 0.38 * cos(6.28318 * (vec3(0.02, 0.28, 0.60) + 0.86 * along));
    // Four lights, evenly spaced, each with a tail
    float behind = fract(4.0 * (uLight - along));
    float light = exp(-26.0 * behind);
    colour = vec4(mix(paint, vec3(1.0), 0.9 * light), 1.0);
}
`;
