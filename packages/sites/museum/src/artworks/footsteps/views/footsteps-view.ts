import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type FootstepsModel, LOOP_STRIPES } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FootstepsViewBindings {
    /** A fixed value. The view reads all of it, and a press takes the stripes away until it's released. */
    readonly model: FootstepsModel;
    /** The picture is square. */
    readonly size: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws upright stripes, and three pairs of bars that slide across them. The middle pair goes the other way. */
export function FootstepsView({ model, size }: FootstepsViewBindings): Container {
    const picture = createShaderPicture({ name: 'footsteps', width: size, height: size, numbers: ['uTravelled', 'uStripes'], fragment: FRAGMENT });
    const { view } = picture;
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: model.takeStripesAway, onReleased: model.bringStripesBack });
    setRefresh(view, () => {
        picture.setNumber('uTravelled', model.travelled);
        picture.setNumber('uStripes', model.contrast * model.presence);
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
/** How many stripes cross the picture, and how many of them a bar is long. An even number puts both its ends on the same colour. */
const float COUNT = 20.0;
const float BAR = 4.0;
const float LOOP = ${LOOP_STRIPES.toFixed(1)};
const vec3 BLUE = vec3(0.07, 0.07, 0.52);
const vec3 YELLOW = vec3(1.0, 0.94, 0.20);

/** Returns 1 between two places and 0 outside, over the width of a pixel at the ends. */
float findBar(float at, float from, float to, float pixel) {
    return clamp((at - from) / pixel + 0.5, 0.0, 1.0) * clamp((to - at) / pixel + 0.5, 0.0, 1.0);
}

vec3 paint(vec2 at) {
    float x = at.x * COUNT;
    float pixel = abs(dFdx(x));
    // White from each even number to the next odd one
    float isWhite = clamp((0.5 - abs(mod(x, 2.0) - 0.5)) / pixel + 0.5, 0.0, 1.0);
    isWhite = max(isWhite, clamp((mod(x, 2.0) - 2.0) / pixel + 0.5, 0.0, 1.0));
    vec3 colour = mix(vec3(0.52), mix(vec3(0.03), vec3(0.98), isWhite), uStripes);
    float row = floor(at.y * 3.0);
    float across = row == 1.0 ? COUNT - x : x;
    // Each pair starts a third of the way further along
    float back = mod(uTravelled + row * LOOP / 3.0, LOOP) - BAR;
    float y = fract(at.y * 3.0);
    float soft = 3.0 * abs(dFdy(at.y));
    float along = findBar(across, back, back + BAR, pixel);
    colour = mix(colour, BLUE, along * findBar(y, 0.17, 0.44, soft));
    colour = mix(colour, YELLOW, along * findBar(y, 0.56, 0.83, soft));
    return colour;
}
`;
