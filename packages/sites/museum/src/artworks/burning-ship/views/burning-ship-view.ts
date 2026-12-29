import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { BurningShipModel, BurningShipSky } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BurningShipViewBindings {
    /** A fixed value. The view reads all of it. */
    readonly model: BurningShipModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the Burning Ship with a shader, dark hulls against a burning sky. */
export function BurningShipView({ model, width, height }: BurningShipViewBindings): Container {
    const picture = createShaderPicture({
        name: 'burning-ship', width, height, numbers: ['uFlicker', 'uGlow'], pairs: ['uCentre', 'uSpan'], triples: ['uNight', 'uFlame', 'uHeart'], fragment: FRAGMENT,
    });
    setRefresh(picture.view, () => {
        const { spanY } = model;
        const { night, flame, heart } = SKIES[model.sky];
        picture.setPair('uCentre', model.centreX, model.centreY);
        picture.setPair('uSpan', (spanY * width) / height, spanY);
        picture.setNumber('uFlicker', model.flicker);
        picture.setNumber('uGlow', model.glow);
        picture.setTriple('uNight', night);
        picture.setTriple('uFlame', flame);
        picture.setTriple('uHeart', heart);
        picture.apply();
    });
    return picture.view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A sky's colours, from far off, through the flames, to their brightest. */
interface Sky {
    readonly night: readonly [number, number, number];
    readonly flame: readonly [number, number, number];
    readonly heart: readonly [number, number, number];
}

const SKIES: Readonly<Record<BurningShipSky, Sky>> = {
    fire: { night: [0.09, 0.02, 0.05], flame: [0.88, 0.25, 0.05], heart: [1, 0.87, 0.45] },
    moon: { night: [0.02, 0.04, 0.11], flame: [0.24, 0.44, 0.72], heart: [0.93, 0.96, 0.9] },
    dawn: { night: [0.2, 0.13, 0.3], flame: [0.91, 0.45, 0.45], heart: [1, 0.9, 0.7] },
};

const FRAGMENT = `
vec3 paint(vec2 at) {
    // Down the picture is up this plane's second axis, which stands the ships on their keels
    vec2 c = uCentre + (at - 0.5) * uSpan;
    vec2 z = vec2(0.0);
    for (int i = 0; i < 220; i++) {
        z = vec2(z.x * z.x - z.y * z.y, abs(2.0 * z.x * z.y)) + c;
        float size = dot(z, z);
        if (size > 256.0) {
            float steps = max(float(i) + 1.0 - log2(log2(size) * 0.5), 0.0);
            // The slower a point leaves, the nearer the fire it is, and the flames lick to and fro
            float heat = 1.0 - exp(-0.075 * steps * uGlow);
            heat *= 0.86 + 0.14 * cos(6.28318 * (0.22 * steps - uFlicker));
            return heat < 0.5 ? mix(uNight, uFlame, heat * 2.0) : mix(uFlame, uHeart, heat * 2.0 - 1.0);
        }
    }
    return uNight * 0.25;
}
`;
