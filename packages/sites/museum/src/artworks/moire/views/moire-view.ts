import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type MoireModel, SHEET_PATTERNS } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MoireViewBindings {
    /** A fixed value. The view reads all of it, and a drag slides the upper sheet. */
    readonly model: MoireModel;
    /** The picture is square. */
    readonly size: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws both sheets with a shader, the lower one in blue ink and the upper one in red. */
export function MoireView({ model, size }: MoireViewBindings): Container {
    const picture = createShaderPicture({ name: 'moire', width: size, height: size, numbers: ['uPattern', 'uAngle'], pairs: ['uOffset'], fragment: FRAGMENT });
    const { view } = picture;
    view.cursor = 'grab';
    let lastX = 0;
    let lastY = 0;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            model.hold();
            lastX = x;
            lastY = y;
        },
        onMoved: (x, y) => {
            model.slideBy((x - lastX) / size, (y - lastY) / size);
            lastX = x;
            lastY = y;
        },
        onReleased: model.release,
    });
    setRefresh(view, () => {
        picture.setNumber('uPattern', SHEET_PATTERNS.indexOf(model.pattern));
        picture.setNumber('uAngle', model.angle);
        picture.setPair('uOffset', model.offsetX, model.offsetY);
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
/** How many lines, rings or rows of dots fit in the picture's height. */
const float COUNT = 56.0;

/** Returns how much ink a sheet has at a place, from 0 to 1. */
float print(vec2 p) {
    // A pixel, for a line that's 1 from the next
    float soft = COUNT / 480.0;
    if (uPattern > 1.5) {
        vec2 off = fract(p * COUNT * 0.8) - 0.5;
        return clamp(0.5 + (0.40 - length(off)) / soft, 0.0, 1.0);
    }
    float at = COUNT * (uPattern > 0.5 ? length(p) : p.x);
    return clamp(0.5 + (0.25 - abs(fract(at) - 0.5)) / soft, 0.0, 1.0);
}

vec3 paint(vec2 at) {
    vec2 p = at - 0.5;
    vec2 q = p - uOffset;
    float c = cos(uAngle);
    float s = sin(uAngle);
    q = vec2(c * q.x + s * q.y, c * q.y - s * q.x);
    vec3 colour = vec3(0.965, 0.945, 0.90);
    colour *= mix(vec3(1.0), vec3(0.10, 0.30, 0.52), print(p));
    colour *= mix(vec3(1.0), vec3(0.86, 0.26, 0.20), print(q));
    return colour;
}
`;
