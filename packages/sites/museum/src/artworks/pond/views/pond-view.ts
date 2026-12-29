import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { FISH_COUNT, MAX_RINGS, type PondModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PondViewBindings {
    /** A fixed value. The view reads all but the rain, and a touch drops something in the water. */
    readonly model: PondModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the pond from above with a shader: the stones and the fish under the water, the rings on it, and lily pads and the sky's light on top. */
export function PondView({ model, width, height }: PondViewBindings): Container {
    const picture = createShaderPicture({
        name: 'pond', width, height, numbers: ['uSeconds'], triples: ['uStrokes'], tripleLists: { uRings: MAX_RINGS, uFish: FISH_COUNT }, fragment: FRAGMENT,
    });
    const strokes: [number, number, number] = [0, 0, 0];
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    // How far a drag has come since the last ring that it made
    let lastX = 0;
    let lastY = 0;
    listenToPointer({
        target: view,
        onPressed: touch,
        onMoved: (x, y) => {
            if (Math.hypot(x - lastX, y - lastY) > width * 0.05) touch(x, y);
        },
    });
    setRefresh(view, () => {
        for (let i = 0; i < FISH_COUNT; i++) strokes[i] = model.strokes[i];
        picture.setTripleList('uRings', model.rings);
        picture.setTripleList('uFish', model.fish);
        picture.setTriple('uStrokes', strokes);
        picture.setNumber('uSeconds', model.seconds);
        picture.apply();
    });
    return view;

    function touch(x: number, y: number): void {
        lastX = x;
        lastY = y;
        model.touch(x / width, y / height);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const int RINGS = ${MAX_RINGS};
const int FISH = ${FISH_COUNT};

vec2 scatter(vec2 cell) {
    vec2 mixed = vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)));
    return fract(sin(mixed) * 43758.5453);
}

// The stones on the bottom. Each is the part of the bottom that's closest to its own middle
vec3 paintStones(vec2 place) {
    vec2 at = place * 13.0;
    vec2 cell = floor(at);
    float nearest = 9.0;
    float second = 9.0;
    vec2 own = vec2(0.0);
    vec2 off = vec2(0.0);
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 other = cell + vec2(x, y);
            vec2 to = other + 0.15 + 0.7 * scatter(other) - at;
            float away = dot(to, to);
            if (away < nearest) { second = nearest; nearest = away; own = other; off = to; }
            else if (away < second) second = away;
        }
    }
    float edge = sqrt(second) - sqrt(nearest);
    vec2 kind = scatter(own + 17.0);
    vec3 stone = mix(vec3(0.36, 0.40, 0.36), vec3(0.62, 0.55, 0.43), kind.x);
    stone = mix(stone, vec3(0.30, 0.34, 0.40), step(0.72, kind.y));
    stone *= 0.75 + 0.35 * kind.y - 0.45 * dot(off, vec2(0.5, 0.6));
    return mix(vec3(0.07, 0.10, 0.09), stone, smoothstep(0.02, 0.22, edge));
}

// A fish, seen from above. Returns its colour, and how much of it covers the place
vec4 paintFish(vec2 place, vec3 fish, float stroke, float number) {
    vec2 away = place - fish.xy;
    vec2 ahead = vec2(cos(fish.z), sin(fish.z));
    // From its nose at 0.5 to the tip of its tail at -0.62, where 1 is a little over its body's length
    float along = dot(away, ahead) / 0.17;
    float across = dot(away, vec2(-ahead.y, ahead.x)) / 0.17;
    if (abs(along) > 0.8 || abs(across) > 0.4) return vec4(0.0);
    // Its body bends more toward its tail
    float back = clamp(0.35 - along, 0.0, 1.0);
    across += 0.11 * back * back * sin(stroke + 4.0 * along);
    float body = 0.115 * sqrt(max(0.0, 1.0 - pow(max((along - 0.16) / 0.34, 0.0), 2.0))) * smoothstep(-0.52, 0.12, along);
    float tail = smoothstep(-0.36, -0.42, along) * (0.02 + 0.55 * max(0.0, -0.36 - along)) * step(-0.62 + 0.9 * abs(across), along + 0.05);
    // Two fins at its sides, swept back
    float fin = max(0.0, 0.10 - 2.2 * abs(along - 0.10 + 0.9 * (abs(across) - 0.1))) * step(0.06, abs(across));
    float half_ = max(max(body, tail), step(0.001, fin) * 0.2);
    float cover = smoothstep(0.012, -0.012, abs(across) - half_) * smoothstep(0.51, 0.49, along);
    vec2 patchAt = vec2(along * 3.1 + number * 7.3, across * 4.0 + number * 3.7);
    float patches = sin(patchAt.x * 2.1 + sin(patchAt.y * 2.0)) + 0.6 * sin(patchAt.x * 3.7 + 1.0);
    vec3 orange = number < 0.5 ? vec3(0.95, 0.36, 0.12) : number < 1.5 ? vec3(0.93, 0.62, 0.20) : vec3(0.88, 0.22, 0.14);
    vec3 colour = mix(vec3(0.97, 0.94, 0.88), orange, smoothstep(0.0, 0.25, patches));
    colour *= 0.72 + 0.35 * smoothstep(0.12, 0.0, abs(across));
    // Its eyes
    colour *= smoothstep(0.012, 0.022, length(vec2(along - 0.36, abs(across) - 0.052)));
    float see = body > abs(across) ? 1.0 : 0.62;
    return vec4(colour, cover * see);
}

// A lily pad. Returns its colour, and how much of it covers the place
vec4 paintPad(vec2 place, vec3 pad, float turn) {
    vec2 away = place - pad.xy;
    float reach = length(away) / pad.z;
    if (reach > 1.1) return vec4(0.0);
    float angle = atan(away.y, away.x) - turn;
    angle = atan(sin(angle), cos(angle));
    // The notch, from its edge in to its middle
    float notch = smoothstep(0.0, 0.05, abs(angle) * reach - 0.13 * reach);
    float cover = smoothstep(1.0, 0.985, reach) * notch;
    float veins = smoothstep(0.90, 1.0, abs(cos(angle * 6.0))) * smoothstep(1.0, 0.2, reach);
    vec3 green = mix(vec3(0.20, 0.42, 0.20), vec3(0.36, 0.56, 0.24), reach * reach);
    green += 0.10 * veins;
    green = mix(green, vec3(0.52, 0.46, 0.22), smoothstep(0.93, 1.0, reach));
    green *= 0.92 + 0.12 * dot(away / pad.z, vec2(-0.5, -0.8));
    return vec4(green, cover);
}

vec4 paintFlower(vec2 place, vec2 middle, float size) {
    vec2 away = (place - middle) / size;
    float reach = length(away);
    if (reach > 1.1) return vec4(0.0);
    float angle = atan(away.y, away.x);
    vec4 flower = vec4(0.0);
    // Three rounds of petals, each smaller than the one beneath
    for (int i = 0; i < 3; i++) {
        float round_ = float(i);
        float petal = abs(cos(angle * 4.0 + round_ * 0.75));
        float edge = (1.0 - 0.24 * round_) * (0.55 + 0.45 * sqrt(petal));
        float cover = smoothstep(edge, edge - 0.04, reach);
        vec3 pink = mix(vec3(1.0, 0.95, 0.95), vec3(0.93, 0.48, 0.62), smoothstep(0.1, 1.0, reach / edge)) * (0.86 + 0.14 * petal);
        flower = mix(flower, vec4(pink, 1.0), cover);
    }
    return mix(flower, vec4(0.98, 0.78, 0.25, 1.0), smoothstep(0.20, 0.15, reach));
}

vec3 paint(vec2 at) {
    // How the water slopes: the rings, and a breath of wind
    vec2 slope = vec2(0.0);
    for (int i = 0; i < RINGS; i++) {
        float age = uRings[i].z;
        if (age > 6.0) continue;
        vec2 away = at - uRings[i].xy;
        float reach = length(away) + 1e-4;
        float behind = reach - 0.13 * age;
        float width = 0.016 + 0.012 * age;
        float wave = sin(behind * 230.0 / (1.0 + 0.45 * age)) * exp(-behind * behind / (width * width)) * exp(-0.85 * age);
        slope += (away / reach) * wave * smoothstep(0.0, 0.02, reach);
    }
    slope += 0.035 * vec2(
        sin(at.x * 31.0 + at.y * 17.0 + uSeconds * 0.9) + sin(at.y * 43.0 - uSeconds * 0.7),
        cos(at.y * 29.0 - at.x * 13.0 + uSeconds * 0.8) + sin(at.x * 37.0 + uSeconds * 0.6)
    );
    // What's under the water seems to move as the surface tilts
    vec2 below = at + slope * 0.022;
    vec3 colour = paintStones(below);
    vec3 pads[5] = vec3[5](vec3(0.13, 0.17, 0.115), vec3(0.32, 0.09, 0.075), vec3(0.88, 0.80, 0.13), vec3(0.70, 0.93, 0.085), vec3(0.93, 0.56, 0.06));
    float shade = 1.0;
    for (int i = 0; i < 5; i++) shade *= 1.0 - 0.55 * smoothstep(1.15, 0.75, length(below - pads[i].xy - vec2(0.03, 0.045)) / pads[i].z);
    for (int i = 0; i < FISH; i++) shade *= 1.0 - 0.45 * paintFish(below - vec2(0.018, 0.028), uFish[i], uStrokes[i], float(i)).a;
    // Light that the ripples gather into bright lines on the bottom
    float net = sin(below.x * 40.0 + 2.0 * sin(below.y * 23.0 + uSeconds * 0.7)) + sin(below.y * 37.0 + 2.0 * sin(below.x * 27.0 - uSeconds * 0.6));
    colour *= 0.86 + 0.22 * smoothstep(0.9, 2.0, abs(net));
    colour = mix(colour * shade, vec3(0.05, 0.22, 0.22), 0.42);
    for (int i = 0; i < FISH; i++) {
        vec4 fish = paintFish(below, uFish[i], uStrokes[i], float(i));
        colour = mix(colour, mix(fish.rgb, vec3(0.05, 0.22, 0.22), 0.16), fish.a);
    }
    // The sky in the water, which is brighter where the surface tilts toward it
    float tilt = dot(slope, vec2(-0.55, -0.83));
    colour = mix(colour, vec3(0.62, 0.76, 0.80), clamp(0.11 + 0.62 * tilt, 0.0, 0.85));
    colour *= 1.0 - 0.45 * clamp(-tilt, 0.0, 1.0);
    for (int i = 0; i < 5; i++) {
        vec4 pad = paintPad(at + slope * 0.002, pads[i], 0.7 + 2.3 * float(i));
        colour = mix(colour, pad.rgb, pad.a);
    }
    vec4 flower = paintFlower(at, vec2(0.165, 0.150), 0.062);
    colour *= 1.0 - 0.3 * smoothstep(1.3, 0.7, length(at - vec2(0.172, 0.160)) / 0.062);
    return mix(colour, flower.rgb, flower.a);
}
`;
