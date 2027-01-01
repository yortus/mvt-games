import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { BALL_COUNT, BALL_RADIUS, type MunkerModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MunkerViewBindings {
    /** A fixed value. The view reads all of it, and a drag moves a ball. */
    readonly model: MunkerModel;
    /** The picture is square. */
    readonly size: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the stripes, and the balls over them. In each third of the picture, the stripes of one colour are in front of the balls instead. */
export function MunkerView({ model, size }: MunkerViewBindings): Container {
    const picture = createShaderPicture({
        name: 'munker', width: size, height: size, numbers: ['uStripeCount', 'uInFront'], tripleLists: { uBalls: BALL_COUNT }, fragment: FRAGMENT,
    });
    const { view } = picture;
    view.cursor = 'grab';
    let lastX = 0;
    let lastY = 0;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            model.holdBallAt(x / size, y / size);
            lastX = x;
            lastY = y;
        },
        onMoved: (x, y) => {
            model.moveBy((x - lastX) / size, (y - lastY) / size);
            lastX = x;
            lastY = y;
        },
        onReleased: model.release,
    });
    setRefresh(view, () => {
        picture.setNumber('uStripeCount', model.stripeCount);
        picture.setNumber('uInFront', model.areStripesInFront ? 1 : 0);
        picture.setTripleList('uBalls', model.balls);
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const float RADIUS = ${BALL_RADIUS.toFixed(4)};

vec3 look(vec2 at) {
    float stripe = mod(floor(at.y * uStripeCount * 3.0), 3.0);
    vec3 colour = stripe < 0.5 ? vec3(0.95, 0.16, 0.30) : stripe < 1.5 ? vec3(0.12, 0.80, 0.36) : vec3(0.20, 0.32, 0.96);
    if (uInFront > 0.5 && stripe == floor(at.x * 3.0)) return colour;
    for (int i = 0; i < ${BALL_COUNT}; i++) {
        vec2 off = (at - uBalls[i].xy) / RADIUS;
        float away = dot(off, off);
        if (away > 1.0) continue;
        // Every ball is shaded in the same way
        vec3 normal = vec3(off, sqrt(1.0 - away));
        float lit = max(0.0, dot(normal, normalize(vec3(-0.45, -0.65, 0.62))));
        colour = vec3(0.98, 0.80, 0.62) * (0.70 + 0.32 * lit) + 0.30 * pow(lit, 24.0);
    }
    return colour;
}

vec3 paint(vec2 at) {
    // Four looks for each pixel, so the edges are clean
    vec2 pixel = 0.25 * vec2(dFdx(at.x), dFdy(at.y));
    return 0.25 * (look(at + pixel) + look(at - pixel) + look(at + vec2(pixel.x, -pixel.y)) + look(at + vec2(-pixel.x, pixel.y)));
}
`;
