import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { type FrostModel, MAX_SPINES } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FrostViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch breathes on the window. */
    readonly model: FrostModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws a garden at night, out of focus, with the frost in front of it. */
export function FrostView({ model, width, height }: FrostViewBindings): Container {
    const garden = createShaderPicture({ name: 'frost-garden', width, height, numbers: ['uThaw'], fragment: GARDEN });
    const ice = createLinesPicture({
        name: 'frost',
        lineCount: MAX_SPINES,
        spots: { aStart: model.starts, aEnd: model.ends },
        facts: { aTime: model.times, aWidth: model.widths },
        hasRoundEnds: true,
        numbers: ['uSeconds', 'uSize', 'uThaw'],
        place: PLACE_LINE,
    });
    ice.setNumber('uSize', width);
    const view = new Container({ children: [garden.view, ice.view] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.breatheOn(x / width, y / width),
        onMoved: (x, y) => model.breatheOn(x / width, y / width),
    });
    let drawnVersion = -1;
    setRefresh(view, () => {
        const { seconds, thaw, version, spineCount } = model;
        garden.setNumber('uThaw', thaw);
        garden.apply();
        ice.setNumber('uThaw', thaw);
        ice.setNumber('uSeconds', seconds);
        ice.apply();
        if (version === drawnVersion) return;
        drawnVersion = version;
        ice.showLines(spineCount);
        ice.resend('aStart');
        ice.resend('aEnd');
        ice.resend('aTime');
        ice.resend('aWidth');
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const GARDEN = `
// A light that's out of focus
vec3 glow(vec2 at, vec2 middle, float size, vec3 colour) {
    float away = length((at - middle) * vec2(1.0, 1.25)) / size;
    return colour * (0.55 * smoothstep(1.0, 0.86, away) * (0.7 + 0.3 * away) + 0.35 * exp(-1.2 * away * away));
}

float hill(float x, float seed) {
    return 0.035 * sin(x * 5.0 + seed) + 0.018 * sin(x * 13.0 + seed * 2.0);
}

vec3 paint(vec2 at) {
    vec3 night = mix(vec3(0.03, 0.06, 0.17), vec3(0.13, 0.22, 0.42), smoothstep(0.0, 0.75, at.y));
    // As the sun comes up, the sky turns gold
    vec3 morning = mix(vec3(0.42, 0.58, 0.78), vec3(1.0, 0.80, 0.58), smoothstep(0.0, 0.7, at.y));
    vec3 colour = mix(night, morning, uThaw);
    colour += glow(at, vec2(0.70, 0.24), 0.085, vec3(0.75, 0.82, 0.95) * (1.0 - 0.7 * uThaw));
    // Trees, blurred, and then the snow
    float trees = 0.0;
    for (int i = 0; i < 6; i++) {
        float x = 0.04 + 0.19 * float(i) + 0.03 * sin(float(i) * 4.0);
        float tall = 0.24 + 0.09 * sin(float(i) * 2.3);
        float up = (0.80 - at.y) / tall;
        float wide = 0.085 * (1.0 - max(0.0, up));
        trees = max(trees, smoothstep(0.03, -0.03, abs(at.x - x) - wide) * smoothstep(1.08, 0.9, up));
    }
    colour = mix(colour, mix(vec3(0.025, 0.06, 0.12), vec3(0.24, 0.32, 0.36), uThaw), 0.85 * trees);
    vec3 snow = mix(vec3(0.20, 0.29, 0.48), vec3(0.95, 0.88, 0.84), uThaw);
    colour = mix(colour, snow * (1.15 - 0.4 * at.y), smoothstep(-0.02, 0.03, at.y - 0.79 - hill(at.x, 1.0)));
    vec3 lamp = vec3(1.0, 0.62, 0.25) * (1.0 - 0.75 * uThaw);
    colour += glow(at, vec2(0.28, 0.66), 0.055, lamp) + glow(at, vec2(0.36, 0.69), 0.045, lamp * 0.8) + glow(at, vec2(0.58, 0.71), 0.035, lamp * 0.6);
    return colour;
}
`;

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float grown = clamp((uSeconds - aTime) / 0.6, 0.0, 1.0);
    from = aStart * uSize;
    to = mix(aStart, aEnd, grown) * uSize;
    // The sun melts the thin pieces first, and the edges last
    vec2 middle = vec2(0.5, 0.62);
    float chance = fract(sin(line * 12.9898) * 43758.5453);
    float lasts = 0.25 * chance + 0.45 * smoothstep(0.0, 0.7, length(aStart - middle)) + 60.0 * (aWidth - 0.0015);
    float left = 1.0 - smoothstep(lasts, lasts + 0.15, uThaw * 1.2);
    width = aWidth * uSize * (0.4 + 0.6 * grown) * left;
    // Each piece catches the light by the way it lies
    vec2 along = normalize(aEnd - aStart);
    float gleam = pow(abs(dot(along, vec2(0.80, -0.60))), 6.0);
    vec3 ice = mix(vec3(0.56, 0.70, 0.90), vec3(0.96, 0.99, 1.0), 0.25 + 0.55 * gleam + 0.2 * chance);
    colour = vec4(ice, step(0.001, grown) * left);
}
`;
