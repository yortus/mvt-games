import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { BIRD_COUNT, type FlockModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FlockViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch sends the hawk. */
    readonly model: FlockModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the sky after sunset, with each bird as two lines, its wings. The hawk is two more. */
export function FlockView({ model, width, height }: FlockViewBindings): Container {
    const sky = createShaderPicture({ name: 'flock-sky', width, height, fragment: SKY });
    // The same numbers twice, once for each wing, with the hawk after the birds
    const places = new Float32Array(LINE_COUNT * 2);
    const speeds = new Float32Array(LINE_COUNT * 2);
    const birds = createLinesPicture({
        name: 'flock', lineCount: LINE_COUNT, spots: { aPlace: places, aSpeed: speeds }, hasRoundEnds: true, numbers: ['uSeconds', 'uDepth'], place: PLACE_LINE,
    });
    birds.setNumber('uDepth', height);
    const view = new Container({ children: [sky.view, birds.view] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.sendHawk(x / height, y / height),
        onMoved: (x, y) => model.sendHawk(x / height, y / height),
    });
    let drawnSeconds = -1;
    setRefresh(view, () => {
        const { seconds } = model;
        if (seconds === drawnSeconds) return;
        drawnSeconds = seconds;
        for (let i = 0; i < BIRD_COUNT; i++) setBird(i, model.places[i * 2], model.places[i * 2 + 1], model.speeds[i * 2], model.speeds[i * 2 + 1]);
        setBird(BIRD_COUNT, model.hawkX, model.hawkY, Math.cos(model.hawkHeading), Math.sin(model.hawkHeading));
        birds.showLines(model.isHawkHere ? LINE_COUNT : LINE_COUNT - 2);
        birds.resend('aPlace');
        birds.resend('aSpeed');
        birds.setNumber('uSeconds', seconds);
        birds.apply();
    });
    return view;

    function setBird(i: number, x: number, y: number, speedX: number, speedY: number): void {
        const at = i * 4;
        places[at] = x;
        places[at + 1] = y;
        places[at + 2] = x;
        places[at + 3] = y;
        speeds[at] = speedX;
        speeds[at + 1] = speedY;
        speeds[at + 2] = speedX;
        speeds[at + 3] = speedY;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LINE_COUNT = (BIRD_COUNT + 1) * 2;

const SKY = `
float wander(float x) {
    return sin(x * 3.1) + 0.5 * sin(x * 7.3 + 1.0) + 0.25 * sin(x * 17.0 + 2.0);
}

vec3 paint(vec2 at) {
    vec3 high = vec3(0.20, 0.25, 0.46);
    vec3 middle = vec3(0.72, 0.46, 0.55);
    vec3 low = vec3(1.0, 0.68, 0.38);
    vec3 colour = mix(high, middle, smoothstep(0.0, 0.55, at.y));
    colour = mix(colour, low, smoothstep(0.42, 0.84, at.y));
    // Where the sun has just gone down
    vec2 sun = (at - vec2(0.66, 0.86)) * vec2(1.0, 1.7);
    colour += vec3(0.42, 0.22, 0.04) * exp(-7.0 * dot(sun, sun));
    // Long, thin clouds, lit from beneath
    float streak = wander(at.x * 1.4 + at.y * 5.0) * 0.012;
    for (int i = 0; i < 4; i++) {
        float level = 0.30 + 0.115 * float(i) + streak * (1.0 + 0.4 * float(i));
        float thick = 0.012 + 0.010 * sin(at.x * (4.0 + float(i)) + float(i) * 2.0);
        float cloud = smoothstep(thick + 0.012, 0.0, abs(at.y - level)) * smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(at.x * 5.0 + float(i) * 1.9));
        colour = mix(colour, mix(vec3(0.48, 0.32, 0.47), vec3(1.0, 0.62, 0.48), smoothstep(-0.012, 0.014, at.y - level)), 0.45 * cloud);
    }
    // Far hills, near hills, and trees along the nearest
    float far = 0.880 + 0.012 * wander(at.x * 1.6);
    colour = mix(colour, vec3(0.46, 0.30, 0.38), smoothstep(-0.0015, 0.0015, at.y - far));
    float near = 0.925 + 0.010 * wander(at.x * 1.2 + 4.0);
    float trees = 0.0;
    for (int i = 0; i < 9; i++) {
        float x = fract(float(i) * 0.618 + 0.05);
        float size = 0.018 + 0.016 * fract(float(i) * 0.37);
        vec2 away = (at - vec2(x, near - size * 0.95)) * vec2(1.333, 1.0) / size;
        // A round head of leaves with a ragged edge, on a trunk
        float angle = atan(away.y, away.x);
        float ragged = 0.92 + 0.07 * sin(angle * 3.0 + float(i) * 2.0) + 0.05 * sin(angle * 7.0 + float(i) * 5.0) + 0.03 * sin(angle * 17.0);
        float head = smoothstep(0.05, -0.05, length(away * vec2(0.92, 1.15) + vec2(0.0, 0.1)) - ragged * 0.85);
        float trunk = smoothstep(0.05, -0.05, abs(away.x) - 0.09) * step(0.0, away.y);
        trees = max(trees, max(head, trunk));
    }
    return mix(colour, vec3(0.11, 0.08, 0.14), max(trees, smoothstep(-0.0015, 0.0015, at.y - near)));
}
`;

const PLACE_LINE = `
const float HAWK = ${BIRD_COUNT}.0;

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float bird = floor(line / 2.0);
    float side = mod(line, 2.0) * 2.0 - 1.0;
    float isHawk = step(HAWK - 0.5, bird);
    float own = fract(sin(bird * 12.9898) * 43758.5453);
    vec2 ahead = normalize(aSpeed + vec2(1e-5, 0.0));
    vec2 across = vec2(-ahead.y, ahead.x) * side;
    // Starlings beat their wings ten times a second or so, and the hawk hardly at all
    float beat = mix(sin(uSeconds * (52.0 + 14.0 * own) + own * 40.0), 0.75, isHawk);
    // Some fly nearer to us than others
    float span = mix(uDepth * (0.0052 + 0.0036 * own), uDepth * 0.034, isHawk);
    from = aPlace * uDepth + ahead * span * 0.35;
    to = aPlace * uDepth + (across * (0.55 + 0.45 * beat) - ahead * 0.55) * span;
    width = mix(span * 0.36, span * 0.26, isHawk) * mix(1.0, 0.35, end);
    colour = vec4(0.10, 0.07, 0.13, mix(0.62 + 0.38 * own, 1.0, isHawk));
}
`;
