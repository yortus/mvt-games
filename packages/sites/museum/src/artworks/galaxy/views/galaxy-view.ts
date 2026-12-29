import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { type GalaxyModel, STAR_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface GalaxyViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag tilts the galaxy. */
    readonly model: GalaxyModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the far sky and the galaxy's haze with a shader, and its stars as dots of light, which the GPU moves. */
export function GalaxyView({ model, width, height }: GalaxyViewBindings): Container {
    const sky = createShaderPicture({ name: 'galaxy', width, height, numbers: ['uShape', 'uTilt', 'uLight'], fragment: FRAGMENT });
    sky.setNumber('uShape', width / height);
    const stars = createLinesPicture({
        name: 'galaxy-stars',
        lineCount: STAR_COUNT,
        facts: { aRadius: model.radii, aTurn: model.turns, aKind: model.kinds },
        isLight: true,
        isSoft: true,
        hasRoundEnds: true,
        numbers: ['uAge', 'uIsWave', 'uTilt', 'uSpin', 'uLight'],
        pairs: ['uSize'],
        place: PLACE_STAR,
    });
    stars.setPair('uSize', width, height);
    const view = new Container({ children: [sky.view, stars.view] });
    view.cursor = 'pointer';
    let fromX = 0;
    let fromY = 0;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            fromX = x;
            fromY = y;
        },
        onMoved: (x, y) => {
            model.tiltBy((fromY - y) / height * 2.4, (fromX - x) / width * 4);
            fromX = x;
            fromY = y;
        },
    });
    setRefresh(view, () => {
        const { age, armKind, tilt, spin, light } = model;
        sky.setNumber('uTilt', tilt);
        sky.setNumber('uLight', light);
        sky.apply();
        stars.setNumber('uAge', age);
        stars.setNumber('uIsWave', armKind === 'waves' ? 1 : 0);
        stars.setNumber('uTilt', tilt);
        stars.setNumber('uSpin', spin);
        stars.setNumber('uLight', light);
        stars.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLACE_STAR = `
// How far round from the middle an arm is, at this distance out. The ends of the arms trail behind
float findArm(float radius) {
    return -2.6 * log(radius + 0.10);
}

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float radius = aRadius;
    // Every star goes at about the same speed, so the ones further in come round sooner
    float pace = 0.085 / (radius + 0.09);
    float turn = aTurn + pace * uAge;
    // How far the star is from the nearest of two arms. An arm of stars was made with it. A wave turns slowly, whatever the stars do
    float arm = uIsWave > 0.5 ? turn - findArm(radius) - 0.10 * uAge : aTurn - findArm(radius);
    float off = sin(arm);
    float inArm = exp(-3.6 * off * off) * smoothstep(0.05, 0.20, radius);
    // Stars crowd in toward an arm
    turn -= 0.36 * sin(2.0 * arm) * smoothstep(0.04, 0.22, radius);
    float swell = 1.0 + 0.05 * cos(2.0 * arm);
    float thick = (fract(aKind * 91.7) - 0.5) * (0.035 + 0.16 * exp(-radius * radius * 60.0));
    vec2 flat2 = radius * swell * vec2(cos(turn + uSpin), sin(turn + uSpin));
    vec2 seen = vec2(flat2.x, flat2.y * cos(uTilt) - thick * sin(uTilt));
    float nearness = 1.0 + 0.16 * flat2.y * sin(uTilt);
    from = to = 0.5 * uSize + seen * nearness * 0.47 * uSize.x;
    // Young stars are blue, and light up only in an arm. Old ones are gold, and are everywhere
    float isYoung = step(0.45, aKind) * inArm;
    float isBig = step(0.988, fract(aKind * 37.3));
    vec3 old = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.90, 0.74), fract(aKind * 13.1));
    vec3 young = mix(vec3(0.50, 0.68, 1.0), vec3(0.86, 0.92, 1.0), fract(aKind * 17.9));
    vec3 own = mix(old, young, isYoung);
    // Here and there along an arm, a cloud where stars are being born
    float isCloud = step(0.982, aKind) * inArm;
    own = mix(own, vec3(1.0, 0.28, 0.48), isCloud);
    width = (2.5 + 3.2 * isBig * inArm + 6.0 * isCloud) * uSize.y / 640.0 * nearness * 1.5;
    float bright = mix(0.34, 1.0, inArm) * mix(1.0, 0.75, smoothstep(0.6, 1.1, radius));
    colour = vec4(own, bright * uLight * (isCloud > 0.5 ? 0.5 : 1.0));
}
`;

const FRAGMENT = `
float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 paint(vec2 at) {
    vec2 place = (at - 0.5) * vec2(uShape, 1.0);
    vec3 colour = vec3(0.006, 0.007, 0.018) + vec3(0.010, 0.006, 0.020) * exp(-3.0 * dot(place, place));
    for (float layer = 0.0; layer < 2.0; layer++) {
        vec2 cells = place * mix(55.0, 24.0, layer) + 30.0;
        vec2 cell = floor(cells);
        float star = pick(cell + layer * 17.0);
        vec2 middle = 0.25 + 0.5 * vec2(pick(cell + 3.0), pick(cell + 9.0));
        colour += mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.8, 0.6), pick(cell + 5.0)) * step(0.93, star) * smoothstep(0.13, 0.02, length(fract(cells) - middle)) * (0.25 + 0.6 * pick(cell + 1.0));
    }
    // The haze of all the stars that are too faint to draw
    vec2 flat2 = vec2(place.x, place.y / max(0.28, cos(uTilt))) / uShape * 2.0;
    float far = length(flat2);
    float bulge = length(vec2(place.x, place.y / mix(1.0, 0.62, uTilt / 1.4)));
    vec3 haze = vec3(0.19, 0.20, 0.36) * exp(-2.8 * far) + vec3(1.0, 0.74, 0.46) * (0.50 * exp(-19.0 * bulge) + 0.55 * exp(-900.0 * bulge * bulge));
    return colour + haze * uLight;
}
`;
