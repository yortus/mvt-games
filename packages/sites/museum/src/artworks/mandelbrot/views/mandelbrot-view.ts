import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { MandelbrotModel, MandelbrotPalette } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MandelbrotViewBindings {
    /** A fixed value. The view reads all of it. */
    readonly model: MandelbrotModel;
    readonly width: number;
    readonly height: number;
    /** The most steps to follow a point for. A test draws with fewer, since its renderer works out every pixel on the CPU. */
    readonly maxSteps?: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the Mandelbrot set with a shader, which works out each pixel's colour on the GPU. */
export function MandelbrotView({ model, width, height, maxSteps = MAX_STEPS }: MandelbrotViewBindings): Container {
    const picture = createShaderPicture({
        name: 'mandelbrot', width, height, numbers: ['uColourShift', 'uSteps'], pairs: ['uCentre', 'uSpan'], triples: ['uOffsets', 'uInk'], fragment: FRAGMENT,
    });
    setRefresh(picture.view, () => {
        const { spanY } = model;
        const { offsets, ink } = PALETTES[model.palette];
        picture.setPair('uCentre', model.centreX, model.centreY);
        picture.setPair('uSpan', (spanY * width) / height, spanY);
        // The deeper the view, the longer a point takes to show whether it stays
        picture.setNumber('uSteps', maxSteps * (0.4 + 0.6 * model.depth));
        picture.setNumber('uColourShift', model.colourShift);
        picture.setTriple('uOffsets', offsets);
        picture.setTriple('uInk', ink);
        picture.apply();
    });
    return picture.view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const MAX_STEPS = 600;

/** A round of colours: how far out of step its red, green and blue waves are, and the colour of the points that stay. */
interface Palette {
    readonly offsets: readonly [number, number, number];
    readonly ink: readonly [number, number, number];
}

const PALETTES: Readonly<Record<MandelbrotPalette, Palette>> = {
    dusk: { offsets: [0, 0.1, 0.22], ink: [0.02, 0.02, 0.06] },
    copper: { offsets: [0.02, -0.06, -0.13], ink: [0.06, 0.02, 0.01] },
    reef: { offsets: [0.42, 0.16, 0.08], ink: [0, 0.04, 0.07] },
};

const FRAGMENT = `
vec3 paint(vec2 at) {
    vec2 c = uCentre + (at - 0.5) * vec2(uSpan.x, -uSpan.y);
    // The two largest parts of the set never let a point go, so there's no need to follow one from inside them
    float fromCusp = (c.x - 0.25) * (c.x - 0.25) + c.y * c.y;
    if (fromCusp * (fromCusp + c.x - 0.25) < 0.25 * c.y * c.y || (c.x + 1.0) * (c.x + 1.0) + c.y * c.y < 0.0625) return uInk;
    vec2 z = vec2(0.0);
    for (int i = 0; i < 1000; i++) {
        if (float(i) > uSteps) break;
        z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
        float size = dot(z, z);
        if (size > 256.0) {
            // How far past the edge it went, so the colours run smoothly from one step to the next
            float steps = float(i) + 1.0 - log2(log2(size) * 0.5);
            return mix(uInk, sweep(0.16 * sqrt(max(steps, 0.0)) + uColourShift, uOffsets), smoothstep(0.0, 5.0, steps));
        }
    }
    return uInk;
}
`;
