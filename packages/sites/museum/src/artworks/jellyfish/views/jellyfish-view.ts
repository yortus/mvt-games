import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { JELLYFISH_COUNT, type JellyfishModel, POINTS_PER_ARM, TOTAL_ARMS } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface JellyfishViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch calls the jellyfish. */
    readonly model: JellyfishModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the water and the bells with a shader, and the arms as thin lines of light. */
export function JellyfishView({ model, width, height }: JellyfishViewBindings): Container {
    const water = createShaderPicture({
        name: 'jellyfish', width, height,
        numbers: ['uSeconds', 'uDaylight'], pairs: ['uWater'], tripleLists: { uBells: JELLYFISH_COUNT, uPoses: JELLYFISH_COUNT }, fragment: FRAGMENT,
    });
    water.setPair('uWater', width / height, 1);
    const arms = createLinesPicture({
        name: 'jellyfish-arms',
        lineCount: TOTAL_ARMS * POINTS_PER_ARM - 1,
        paths: { aArm: model.arms },
        isLight: true,
        numbers: ['uDepth', 'uDaylight'],
        tripleLists: { uPoses: JELLYFISH_COUNT },
        place: PLACE_LINE,
    });
    arms.setNumber('uDepth', height);
    const view = new Container({ children: [water.view, arms.view] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.callTo(x / height, y / height),
        onMoved: (x, y) => model.callTo(x / height, y / height),
    });
    let drawnVersion = model.version;
    setRefresh(view, () => {
        const { bells, poses, seconds, daylight, version } = model;
        water.setTripleList('uBells', bells);
        water.setTripleList('uPoses', poses);
        water.setNumber('uSeconds', seconds);
        water.setNumber('uDaylight', daylight);
        water.apply();
        arms.setTripleList('uPoses', poses);
        arms.setNumber('uDaylight', daylight);
        arms.apply();
        if (version === drawnVersion) return;
        drawnVersion = version;
        arms.resend('aArm');
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The colour of a jellyfish, from the number it was given: rose, gold, or blue-green. */
const FIND_COLOUR = `
vec3 findColour(float number) {
    vec3 rose = vec3(1.0, 0.46, 0.62);
    vec3 gold = vec3(1.0, 0.70, 0.42);
    vec3 blue = vec3(0.45, 0.80, 1.0);
    return number < 0.5 ? mix(rose, gold, number * 2.0) : mix(gold, blue, smoothstep(0.5, 0.75, number));
}
`;

const FRAGMENT = `
const int COUNT = ${JELLYFISH_COUNT};
${FIND_COLOUR}

float speckle(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

// Specks that drift in the water, in squares of this size
float paintSpecks(vec2 place, float size, float speed) {
    vec2 at = place / size + vec2(0.06 * sin(uSeconds * 0.2), uSeconds * speed);
    vec2 cell = floor(at);
    vec2 middle = vec2(speckle(cell), speckle(cell + 7.0)) * 0.7 + 0.15;
    float bright = speckle(cell + 3.0);
    return smoothstep(0.045, 0.0, length(at - cell - middle)) * step(0.55, bright) * bright;
}

vec3 paint(vec2 at) {
    vec2 place = at * uWater;
    vec3 dark = mix(vec3(0.012, 0.035, 0.09), vec3(0.004, 0.010, 0.035), at.y);
    vec3 lit = mix(vec3(0.10, 0.42, 0.58), vec3(0.015, 0.10, 0.22), smoothstep(0.0, 1.0, at.y));
    vec3 colour = mix(dark, lit, uDaylight);
    // Shafts of light from the surface
    float slant = place.x + 0.35 * place.y;
    float shafts = sin(slant * 9.0 + 0.15 * uSeconds) + sin(slant * 15.0 - 0.11 * uSeconds + 1.0) + sin(slant * 23.0 + 0.19 * uSeconds);
    colour += vec3(0.10, 0.22, 0.24) * uDaylight * smoothstep(0.4, 2.6, shafts) * (1.0 - at.y) * (1.0 - at.y);
    colour += vec3(0.35, 0.50, 0.55) * (0.35 * paintSpecks(place, 0.045, 0.05) + 0.6 * paintSpecks(place + 3.0, 0.085, 0.08));
    for (int i = 0; i < COUNT; i++) {
        vec3 bell = uBells[i];
        vec3 pose = uPoses[i];
        vec2 away = (place - bell.xy) / bell.z;
        float far = dot(away, away);
        if (far > 16.0) continue;
        vec3 own = findColour(pose.z);
        // A glow in the water all round it
        colour += own * 0.10 * exp(-0.55 * far) * (1.0 - 0.5 * uDaylight);
        vec2 ahead = vec2(cos(pose.x), sin(pose.x));
        float up = dot(away, ahead);
        float across = dot(away, vec2(-ahead.y, ahead.x));
        // Squeezed, the bell is narrower and taller
        float wide = 1.05 - 0.30 * pose.y;
        float tall = 0.92 + 0.26 * pose.y;
        float level = up / tall;
        if (level > 1.05 || level < -0.2 || abs(across) > 1.4) continue;
        // Its side curves in again below its widest part
        float side = wide * sqrt(max(0.0, 1.0 - level * level * (level > 0.0 ? 1.0 : 9.0))) ;
        // The lower edge is scalloped, seen from a little below
        float turn = asin(clamp(across / max(side, 1e-3), -1.0, 1.0));
        float rim = -0.06 + 0.10 * cos(turn) * -1.0 + 0.025 * cos(turn * 16.0);
        float soft = 0.004 / bell.z;
        float inside = smoothstep(soft, -soft, abs(across) - side) * smoothstep(rim - soft, rim + soft, level);
        if (inside <= 0.0) continue;
        float edge = 1.0 - cos(turn);
        // Thin in the middle, and brighter where you look along its skin
        float skin = 0.16 + 0.55 * edge * edge + 0.30 * smoothstep(0.55, 1.0, level);
        float ribs = pow(0.5 + 0.5 * cos(turn * 16.0), 8.0) * smoothstep(0.75, 0.0, level) * 0.22;
        float hem = smoothstep(0.10, 0.0, level - rim) * 0.42;
        // Four rings inside it, near the top
        float ring = 0.0;
        for (int j = 0; j < 3; j++) {
            vec2 to = vec2(across - (float(j) - 1.0) * 0.36 * wide, level - 0.42 + 0.06 * abs(float(j) - 1.0));
            ring += smoothstep(0.075, 0.02, abs(length(to * vec2(1.0, 1.35)) - 0.15));
        }
        vec3 light = own * (skin + ribs + hem) + mix(own, vec3(1.0), 0.45) * 0.42 * ring;
        float gleam = smoothstep(0.24, 0.0, length(vec2(across + 0.38 * wide, (level - 0.62) * 1.4)));
        light += vec3(0.9, 1.0, 1.0) * 0.22 * gleam;
        colour = mix(colour, colour * 0.55 + light, inside);
    }
    return colour;
}
`;

const PLACE_LINE = `
const float POINTS = ${POINTS_PER_ARM}.0;
const float ARMS = ${TOTAL_ARMS / JELLYFISH_COUNT}.0;
${FIND_COLOUR}

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float point = mod(line, POINTS);
    float arm = floor(line / POINTS);
    int jellyfish = int(arm / ARMS);
    float inJellyfish = mod(arm, ARMS);
    from = aArmFrom * uDepth;
    to = aArmTo * uDepth;
    float along = (point + end) / (POINTS - 1.0);
    float isFrill = step(ARMS - 3.5, inJellyfish);
    float nearness = float(jellyfish) / ${JELLYFISH_COUNT - 1}.0;
    width = mix(1.0, 2.0, nearness) * mix(1.0 - 0.5 * along, 3.6 * (1.0 - along) + 1.2 * abs(sin(9.0 * along + inJellyfish)), isFrill);
    float bright = mix(0.75, 0.36, isFrill) * (1.0 - along) * mix(0.6, 1.0, nearness) * (1.0 - 0.35 * uDaylight);
    colour = vec4(findColour(uPoses[jellyfish].z), bright);
    // The line from one arm's tip to the next arm's top isn't part of either
    if (point > POINTS - 1.5) {
        to = from;
        colour.a = 0.0;
    }
}
`;
