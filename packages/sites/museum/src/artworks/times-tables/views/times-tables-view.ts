import { Container, Graphics } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { MAX_DOTS, type TimesTablesModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TimesTablesViewBindings {
    readonly model: Pick<TimesTablesModel, 'table' | 'dotCount'>;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the lines in light, from gold for the shortest to violet for the longest. The GPU works out where each one goes. */
export function TimesTablesView({ model, width, height }: TimesTablesViewBindings): Container {
    const radius = Math.min(width, height) * 0.45;
    const lines = createLinesPicture({
        name: 'times-tables', lineCount: MAX_DOTS, isLight: true, numbers: ['uTable', 'uDots', 'uRadius'], pairs: ['uMiddle'], place: PLACE_LINE,
    });
    const dots = createLinesPicture({
        name: 'times-tables-dots', lineCount: MAX_DOTS, hasRoundEnds: true, numbers: ['uDots', 'uRadius'], pairs: ['uMiddle'], place: PLACE_DOT,
    });
    for (const picture of [lines, dots]) {
        picture.setNumber('uRadius', radius);
        picture.setPair('uMiddle', width / 2, height / 2);
    }
    const background = new Graphics().rect(0, 0, width, height).fill(0x120d1f);
    const view = new Container({ children: [background, lines.view, dots.view] });
    setRefresh(view, () => {
        const { table, dotCount } = model;
        lines.setNumber('uTable', table);
        for (let i = 0; i < 2; i++) {
            const picture = i === 0 ? lines : dots;
            picture.setNumber('uDots', dotCount);
            picture.showLines(dotCount);
            picture.apply();
        }
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Dot 0 is on the left, so that the heart of the two times table lies on its side, and dots count clockwise. */
const PLACE_ON_CIRCLE = `
vec2 placeOnCircle(float number) {
    float angle = 6.2831853 * number / uDots + 3.1415927;
    return uMiddle + uRadius * vec2(cos(angle), sin(angle));
}
`;

const PLACE_LINE = `
${PLACE_ON_CIRCLE}
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = placeOnCircle(line);
    // Only the part of the way round that's left over matters, and the smaller the number, the more exact its angle
    to = placeOnCircle(mod(line * uTable, uDots));
    width = 1.1;
    float reach = length(to - from) / (2.0 * uRadius);
    vec3 light = 0.55 + 0.45 * cos(6.28318 * (vec3(0.00, 0.16, 0.42) + 0.62 * reach));
    // Fewer lines are brighter, so that the picture is about as bright with any number of dots
    colour = vec4(light, clamp(0.62 * sqrt(240.0 / uDots), 0.4, 1.0));
}
`;

const PLACE_DOT = `
${PLACE_ON_CIRCLE}
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = placeOnCircle(line);
    to = from;
    width = clamp(500.0 / uDots, 1.8, 6.0);
    colour = vec4(0.96, 0.90, 0.80, 1.0);
}
`;
