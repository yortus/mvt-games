import { Container, Graphics } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { createShaderPicture } from '../../shared';
import type { JuliaModel, JuliaPalette } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface JuliaViewBindings {
    /** A fixed value. The view reads all of it, and a drag across the picture holds its shape number. */
    readonly model: JuliaModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws a Julia set with a shader, which works out each pixel's colour on
 * the GPU. A drag across the picture holds the shape number at the point
 * under the pointer, and a ring marks it.
 */
export function JuliaView({ model, width, height }: JuliaViewBindings): Container {
    const picture = createShaderPicture({
        name: 'julia', width, height, numbers: ['uColourShift'], pairs: ['uSpan', 'uShape'], triples: ['uOffsets', 'uTint'], fragment: FRAGMENT,
    });
    picture.setPair('uSpan', (SPAN_Y * width) / height, SPAN_Y);
    const ring = new Graphics().circle(0, 0, 11).stroke({ color: 0x000000, alpha: 0.5, width: 5 }).circle(0, 0, 11).stroke({ color: 0xffffff, width: 2.5 });
    const view = new Container({ children: [picture.view, ring] });
    view.cursor = 'crosshair';
    const pixelsPerUnit = height / SPAN_Y;

    const holdShapeUnder = (x: number, y: number): void => model.holdShapeAt((x - width / 2) / pixelsPerUnit, (height / 2 - y) / pixelsPerUnit);
    listenToPointer({ target: view, onPressed: holdShapeUnder, onMoved: holdShapeUnder, onReleased: model.releaseShape });

    setRefresh(view, () => {
        const { shapeX, shapeY } = model;
        const { offsets, tint } = PALETTES[model.palette];
        picture.setPair('uShape', shapeX, shapeY);
        picture.setNumber('uColourShift', model.colourShift);
        picture.setTriple('uOffsets', offsets);
        picture.setTriple('uTint', tint);
        picture.apply();
        ring.visible = model.isShapeHeld;
        ring.position.set(width / 2 + shapeX * pixelsPerUnit, height / 2 - shapeY * pixelsPerUnit);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the plane the picture is tall. */
const SPAN_Y = 2.4;

/** A sweep of colours: how far out of step its red, green and blue waves are, and a tint over them all. */
interface Palette {
    readonly offsets: readonly [number, number, number];
    readonly tint: readonly [number, number, number];
}

const PALETTES: Readonly<Record<JuliaPalette, Palette>> = {
    ember: { offsets: [0.55, 0.42, 0.3], tint: [1, 0.86, 0.72] },
    ice: { offsets: [0.28, 0.42, 0.52], tint: [0.74, 0.92, 1] },
    moss: { offsets: [0.46, 0.52, 0.36], tint: [0.8, 0.88, 0.6] },
};

const FRAGMENT = `
const int MAX_STEPS = 200;

vec3 paint(vec2 at) {
    vec2 z = (at - 0.5) * vec2(uSpan.x, -uSpan.y);
    for (int i = 0; i < MAX_STEPS; i++) {
        z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + uShape;
        float size = dot(z, z);
        if (size > 256.0) {
            // How far past the edge it went, so the colours run smoothly from one step to the next
            float steps = float(i) + 1.0 - log2(log2(size) * 0.5);
            return sweep(0.12 * sqrt(max(steps, 0.0)) - uColourShift, uOffsets) * uTint * smoothstep(0.0, 5.0, steps);
        }
    }
    return vec3(0.02, 0.02, 0.05);
}
`;
