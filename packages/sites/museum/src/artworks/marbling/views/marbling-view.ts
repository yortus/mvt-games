import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { MARBLING_PALETTES } from '../data';
import { type MarblingModel, STEP_COUNT, TINE_FADE } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MarblingViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag moves the stylus through the bath. */
    readonly model: MarblingModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the bath, by working out for each pixel where its paint was dropped. */
export function MarblingView({ model, width, height }: MarblingViewBindings): Container {
    const { view, setNumber, setPair, setTripleList, apply } = createShaderPicture({
        name: 'marbling', width, height, fragment: FRAGMENT, numbers: ['uStepCount', 'uStrength'], pairs: ['uSize'],
        tripleLists: { uPlaces: STEP_COUNT, uAmounts: STEP_COUNT, uPaints: PAINT_COUNT + 1 },
    });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.putIn(x / width, y / height),
        onMoved: (x, y) => model.moveTo(x / width, y / height),
        onReleased: model.liftOut,
    });
    setPair('uSize', width, height);
    const paints = new Float32Array((PAINT_COUNT + 1) * 3);
    let drawnPalette = -1;
    setRefresh(view, () => {
        if (model.paletteIndex !== drawnPalette) {
            drawnPalette = model.paletteIndex;
            const { bath, paints: colours } = MARBLING_PALETTES[drawnPalette];
            paints.set([bath, ...colours].flatMap((colour) => [((colour >> 16) & 255) / 255, ((colour >> 8) & 255) / 255, (colour & 255) / 255]));
            setTripleList('uPaints', paints);
        }
        setTripleList('uPlaces', model.places);
        setTripleList('uAmounts', model.amounts);
        setNumber('uStepCount', model.stepCount);
        setNumber('uStrength', model.strength);
        apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PAINT_COUNT = 5;

const FRAGMENT = `
float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

/** Finds the paint at a place, by undoing the steps from the last to the first. */
vec3 findPaint(vec2 at) {
    for (int i = int(uStepCount) - 1; i >= 0; i--) {
        vec3 place = uPlaces[i];
        vec3 amount = uAmounts[i];
        if (amount.x < 0.5) {
            vec2 away = at - place.xy;
            float far = dot(away, away);
            float size = place.z * place.z;
            if (far < size) return uPaints[1 + int(amount.y + 0.5)];
            at = place.xy + away * sqrt(1.0 - size / far);
        }
        else if (amount.x < 2.5) {
            vec2 along = vec2(cos(place.x), sin(place.x));
            float across = dot(at, vec2(-along.y, along.x)) - place.y;
            if (amount.x < 1.5) {
                // Each tine drags what's beside it, and hardly moves what's further off
                float off = abs(across - place.z * floor(across / place.z + 0.5));
                float fade = min(${TINE_FADE}, 0.30 * place.z);
                at -= along * amount.y * exp(-off / fade);
            }
            else at -= along * amount.y * sin(6.28318 * across / place.z);
        }
        else {
            vec2 whole = amount.yz;
            float reach = max(length(whole), 1e-4);
            vec2 along = whole / reach;
            vec2 away = at - place.xy;
            float share = clamp(dot(away, along), 0.0, reach);
            float off = length(away - along * share);
            // Paint can't be dragged further than the stylus went
            at -= along * min(reach, 0.16) * exp(-off / 0.028) * smoothstep(0.0, 0.05, reach);
        }
    }
    return uPaints[0];
}

vec3 paint(vec2 at) {
    // Four places in each pixel, so that the edges are smooth
    vec2 pixel = vec2(length(vec2(dFdx(at.x), dFdy(at.x))), length(vec2(dFdx(at.y), dFdy(at.y))));
    vec3 colour = findPaint(at + pixel * vec2(-0.125, -0.375)) + findPaint(at + pixel * vec2(0.375, -0.125))
        + findPaint(at + pixel * vec2(0.125, 0.375)) + findPaint(at + pixel * vec2(-0.375, 0.125));
    colour *= 0.25;
    vec2 cell = at * uSize / 1.6;
    float grain = pick(floor(cell)) * 0.5 + pick(floor(cell * 0.37)) * 0.5;
    return mix(uPaints[0], colour, uStrength) * (0.965 + 0.06 * grain);
}
`;
