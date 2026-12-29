import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { BatikDye, BatikModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BatikViewBindings {
    /** A fixed value. The view reads all of it. */
    readonly model: BatikModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the folded cloth with a shader: how far each point travels as it's folded decides how much dye it takes. */
export function BatikView({ model, width, height }: BatikViewBindings): Container {
    const picture = createShaderPicture({
        name: 'batik', width, height, numbers: ['uFolds'], pairs: ['uShift', 'uSpan'], triples: ['uCloth', 'uPale', 'uDeep'], fragment: FRAGMENT,
    });
    picture.setPair('uSpan', (SPAN_Y * width) / height, SPAN_Y);
    setRefresh(picture.view, () => {
        const { cloth, pale, deep } = DYES[model.dye];
        picture.setNumber('uFolds', model.folds);
        picture.setPair('uShift', model.shiftX, model.shiftY);
        picture.setTriple('uCloth', cloth);
        picture.setTriple('uPale', pale);
        picture.setTriple('uDeep', deep);
        picture.apply();
    });
    return picture.view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the plane the picture is tall. */
const SPAN_Y = 3;

/** The cloth's own colour, and the dye's where it took lightly and where it took well. */
interface Dye {
    readonly cloth: readonly [number, number, number];
    readonly pale: readonly [number, number, number];
    readonly deep: readonly [number, number, number];
}

const DYES: Readonly<Record<BatikDye, Dye>> = {
    indigo: { cloth: [0.95, 0.92, 0.84], pale: [0.38, 0.55, 0.7], deep: [0.07, 0.12, 0.3] },
    madder: { cloth: [0.96, 0.9, 0.78], pale: [0.82, 0.42, 0.28], deep: [0.33, 0.06, 0.08] },
    weld: { cloth: [0.97, 0.94, 0.82], pale: [0.87, 0.7, 0.24], deep: [0.26, 0.28, 0.1] },
};

const FRAGMENT = `
vec3 paint(vec2 at) {
    vec2 z = (at - 0.5) * uSpan;
    float reach = 0.0;
    float travelled = 0.0;
    float weight = 0.0;
    for (int i = 0; i < 17; i++) {
        // The last fold counts for only as much of it as has been made
        float part = clamp(uFolds - float(i), 0.0, 1.0);
        if (part <= 0.0) break;
        z = abs(z) / (dot(z, z) + 1e-6) + uShift;
        float next = length(z);
        travelled += part * abs(next - reach);
        weight += part;
        reach = next;
    }
    // How far it travelled at each fold, as a wave, so the dye comes and goes in bands
    float dye = 0.5 - 0.5 * cos(6.28318 * 1.15 * sqrt(travelled / weight));
    vec3 colour = dye < 0.5 ? mix(uCloth, uPale, smoothstep(0.08, 0.5, dye)) : mix(uPale, uDeep, smoothstep(0.5, 0.94, dye));
    // The weave
    vec2 thread = sin(at * vec2(480.0, 600.0) * 1.5708);
    return colour * (0.985 + 0.015 * thread.x * thread.y);
}
`;
