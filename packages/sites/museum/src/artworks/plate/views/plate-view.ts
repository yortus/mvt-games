import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { GRAIN_COUNT, PLATE_NOTES, type PlateModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PlateViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch puts a finger on the plate. */
    readonly model: PlateModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the plate with a shader, which shows faintly how it shakes, and each grain of sand as a dot with a shadow. */
export function PlateView({ model, width, height }: PlateViewBindings): Container {
    const plate = createShaderPicture({ name: 'plate', width, height, fragment: FRAGMENT, numbers: ['uShaking', 'uFingerShown'], pairs: ['uLines', 'uMix', 'uFinger'] });
    const layers = [{ size: 0.0056, isShadow: 1 }, { size: 0.0042, isShadow: 0 }].map(({ size, isShadow }) => {
        const dots = createLinesPicture({
            name: 'plate-sand',
            lineCount: GRAIN_COUNT,
            spots: { aGrain: model.grains },
            hasRoundEnds: true,
            numbers: ['uHeight', 'uSize', 'uIsShadow'],
            place: PLACE_GRAIN,
        });
        dots.setNumber('uHeight', height);
        dots.setNumber('uSize', size);
        dots.setNumber('uIsShadow', isShadow);
        dots.apply();
        return dots;
    });
    const view = new Container({ children: [plate.view, ...layers.map((dots) => dots.view)] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: touch, onMoved: touch, onReleased: model.letGo });

    setRefresh(view, () => {
        const { noteIndex, mix, shaking, finger } = model;
        const { across, along } = PLATE_NOTES[noteIndex];
        plate.setPair('uLines', across, along);
        plate.setPair('uMix', mix[0], mix[1]);
        plate.setNumber('uShaking', shaking);
        plate.setNumber('uFingerShown', finger === undefined ? 0 : 1);
        if (finger !== undefined) plate.setPair('uFinger', finger.x, finger.y);
        plate.apply();
        for (let i = 0; i < layers.length; i++) layers[i].resend('aGrain');
    });
    return view;

    function touch(x: number, y: number): void {
        model.touch((x / width - EDGE) / (1 - 2 * EDGE), (y / height - EDGE) / (1 - 2 * EDGE));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the picture shows on each side of the plate. */
const EDGE = 0.045;

const PLACE_GRAIN = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float one = fract(sin(line * 12.9898) * 43758.5453);
    from = to = (${EDGE} + (1.0 - 2.0 * ${EDGE}) * aGrain + uIsShadow * vec2(0.0018, 0.0026)) * uHeight;
    width = uSize * (0.75 + 0.5 * one) * uHeight;
    vec3 sand = mix(vec3(0.86, 0.70, 0.45), vec3(1.0, 0.93, 0.76), one);
    colour = uIsShadow > 0.5 ? vec4(0.0, 0.0, 0.02, 0.35) : vec4(sand, 1.0);
}
`;

const FRAGMENT = `
const float EDGE = ${EDGE};

float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 paint(vec2 at) {
    vec2 place = (at - EDGE) / (1.0 - 2.0 * EDGE);
    vec2 past = max(-place, place - 1.0);
    float outside = max(past.x, past.y);
    // The dark cloth that it stands on, with the plate's shadow
    vec3 colour = vec3(0.050, 0.046, 0.056) * (0.85 + 0.3 * pick(floor(at * 300.0)));
    vec2 shade = max(-(place - vec2(0.012, 0.018)), place - vec2(0.012, 0.018) - 1.0);
    colour *= smoothstep(-0.01, 0.035, max(shade.x, shade.y)) * 0.75 + 0.25;
    if (outside < 0.0) {
        // Brushed metal, in fine lines across it, with a broad shine
        float brush = pick(vec2(floor(place.y * 520.0), floor(place.x * 5.0 + 3.0 * pick(vec2(floor(place.y * 520.0), 1.0)))));
        float shine = exp(-pow((place.x + 0.55 * place.y - 0.62) / 0.42, 2.0));
        colour = vec3(0.105, 0.125, 0.165) + vec3(0.055, 0.060, 0.072) * shine + 0.018 * (brush - 0.5);
        vec2 first = cos(3.14159265 * uLines * place);
        vec2 second = cos(3.14159265 * uLines.yx * place);
        float height = 0.5 * (uMix.x * first.x * first.y + uMix.y * second.x * second.y);
        colour += uShaking * (height > 0.0 ? vec3(0.085, 0.060, 0.030) : vec3(0.020, 0.055, 0.110)) * min(1.0, abs(height) * 1.3);
        float edge = -outside;
        colour += vec3(0.16, 0.17, 0.19) * smoothstep(0.006, 0.0, edge) * (past.y > past.x ? (place.y < 0.5 ? 1.0 : 0.25) : 0.55);
        // The finger, as a ring that shines
        float far = length(place - uFinger);
        colour += uFingerShown * vec3(1.0, 0.62, 0.30) * (0.9 * exp(-pow((far - 0.030) / 0.0035, 2.0)) + 0.22 * exp(-pow(far / 0.035, 2.0)));
    }
    return colour;
}
`;
