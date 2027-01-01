import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture, HASH_SHADER } from '../../shared';
import { type BeamModel, LINE_COUNT, LINES_SHOWN, SLOWINGS, STAIN_COLUMNS, STAIN_ROWS } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BeamViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch holds the magnet to the screen. */
    readonly model: BeamModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws a television's screen, with a fish tank on it, as bright in each place as the time since the beam last passed there. */
export function BeamView({ model, width, height }: BeamViewBindings): Container {
    const cells = new Uint8Array(STAIN_COLUMNS * STAIN_ROWS * 4);
    const picture = createShaderPicture({
        name: 'beam', width, height, grid: { columns: STAIN_COLUMNS, rows: STAIN_ROWS, cells },
        numbers: ['uLine', 'uSeconds', 'uPull', 'uSteady', 'uSpot', 'uShake', 'uShakeSeconds'], pairs: ['uMagnet'], fragment: FRAGMENT,
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    const hold = (x: number, y: number): void => model.holdMagnet(x / width, y / height);
    listenToPointer({ target: view, onPressed: hold, onMoved: hold, onReleased: model.takeMagnetAway });
    let drawnVersion = -1;
    setRefresh(view, () => {
        const slowing = SLOWINGS[model.slowingIndex];
        picture.setNumber('uLine', model.beamLine);
        picture.setNumber('uSeconds', model.sceneMs / 1000);
        picture.setNumber('uSteady', slowing === 1 ? 1 : slowing === 30 ? 0.35 : 0.06);
        // The spot itself is only seen when it's slow enough to follow
        picture.setNumber('uSpot', slowing === 2000 ? 1 : 0);
        picture.setPair('uMagnet', model.magnetX, model.magnetY);
        picture.setNumber('uPull', model.pull);
        picture.setNumber('uShake', model.shake);
        picture.setNumber('uShakeSeconds', model.shakeMs / 1000);
        picture.apply();
        if (model.stainVersion === drawnVersion) return;
        drawnVersion = model.stainVersion;
        for (let i = 0; i < model.stains.length; i++) cells[i * 4] = Math.round(model.stains[i] * 255);
        picture.resendGrid();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `${HASH_SHADER}
const float LINES = ${LINE_COUNT}.0;
const float SHOWN = ${LINES_SHOWN}.0;
/** How much of its time along a line the beam spends on the screen. */
const float ACROSS = 0.84;
/** The size of the picture that's being shown, in squares. */
const vec2 SCENE = vec2(160.0, 100.0);
/** Chooses the sizes and places of everything in the tank. This one spreads the fish out at the start, which stays on view for a long time while the beam is slowed down. */
const float TANK = 2732.0;

float pick(float n) { return hash(vec2(n, TANK)); }

/** One fish, facing the way it swims. The place is measured in squares from its middle. */
vec4 drawFish(vec2 p, float size, float beat, vec3 body, vec3 stripe) {
    p /= size;
    float round = length(p * vec2(1.0, 1.75));
    float wag = 0.25 * sin(beat) * smoothstep(-0.6, -1.7, p.x);
    vec2 tail = vec2(p.x + 0.85, p.y + wag);
    bool isTail = tail.x < 0.0 && tail.x > -0.75 && abs(tail.y) < 0.12 - 0.75 * tail.x;
    bool isFin = p.y < -0.42 && p.y > -0.85 && p.x > -0.45 && p.x < 0.3 && p.y > -0.75 - 0.4 * p.x;
    if (round > 1.0 && !isTail && !isFin) return vec4(0.0);
    vec3 colour = mix(body * 1.15, body * 0.62, step(0.12, p.y));
    if (abs(p.x - 0.18) < 0.13 || abs(p.x + 0.42) < 0.12) colour = stripe;
    if (isTail || (isFin && round > 1.0)) colour = body * 0.8;
    float eye = length(p - vec2(0.62, -0.13));
    if (eye < 0.2) colour = vec3(1.0);
    if (eye < 0.1) colour = vec3(0.05);
    return vec4(colour, 1.0);
}

/** The fish tank, in large squares. */
vec3 drawTank(vec2 at) {
    vec2 p = floor(at * SCENE);
    float down = p.y / SCENE.y;
    // Water in eight shades, with light slanting down through it
    vec3 colour = mix(vec3(0.20, 0.72, 0.86), vec3(0.05, 0.16, 0.44), floor(down * 8.0) / 8.0);
    float ray = sin((p.x + p.y * 0.55) * 0.085 + 0.35 * uSeconds) + sin((p.x + p.y * 0.55) * 0.041 - 0.23 * uSeconds);
    colour += vec3(0.10, 0.17, 0.15) * step(0.75, ray) * (1.0 - down);
    // Rocks at the back
    float rock = 80.0 - 15.0 * exp(-pow((p.x - 118.0) / 19.0, 2.0)) - 8.0 * exp(-pow((p.x - 92.0) / 11.0, 2.0)) - 2.0 * pick(floor(p.x / 3.0));
    if (p.y > rock) colour = mix(vec3(0.42, 0.34, 0.50), vec3(0.20, 0.17, 0.34), step(0.5, pick(floor(p.x / 4.0) + 31.0 * floor((p.y - rock) / 4.0))));
    // Weeds, which sway more toward the top
    for (int i = 0; i < 9; i++) {
        float n = float(i);
        float root = i < 5 ? 8.0 + n * 8.0 : 128.0 + (n - 5.0) * 8.0;
        float tall = 24.0 + 34.0 * pick(n + 3.0);
        float up = 92.0 - p.y;
        float x = root + up / tall * 5.0 * sin(0.9 * uSeconds + n * 1.7 + up * 0.09);
        float leaf = 1.4 + 1.3 * step(0.5, fract(up / 7.0 + 0.5 * step(p.x, x)));
        if (up > 0.0 && up < tall && abs(p.x - x) < leaf) colour = mix(vec3(0.08, 0.42, 0.26), vec3(0.45, 0.80, 0.30), up / tall) * (p.x < x ? 1.0 : 0.75);
    }
    for (int i = 0; i < 5; i++) {
        float n = float(i);
        float size = 6.5 + 5.5 * pick(n + 11.0);
        float speed = 9.0 + 8.0 * pick(n + 5.0);
        float way = mod(n, 2.0) < 0.5 ? 1.0 : -1.0;
        float x = mod(pick(n + 23.0) * 220.0 + way * speed * uSeconds + 34.0 * n, 210.0) - 25.0;
        float y = 15.0 + 13.5 * n + 3.0 * sin(0.7 * uSeconds + n * 2.0);
        vec3 body = i == 0 ? vec3(1.0, 0.56, 0.12) : i == 1 ? vec3(0.96, 0.86, 0.22) : i == 2 ? vec3(0.95, 0.30, 0.42) : i == 3 ? vec3(0.62, 0.50, 0.98) : vec3(1.0, 0.70, 0.30);
        vec4 fish = drawFish(vec2((p.x - floor(x)) * way, p.y - floor(y)) + 0.5, size, 7.0 * uSeconds + n, body, i == 3 ? vec3(0.2, 0.9, 0.9) : vec3(0.98, 0.96, 0.90));
        if (fish.a > 0.5) colour = fish.rgb;
    }
    // Bubbles, from between the rocks
    for (int i = 0; i < 7; i++) {
        float n = float(i);
        float rise = fract(pick(n + 41.0) + uSeconds * 0.13);
        vec2 middle = floor(vec2(104.0 + 3.0 * sin(rise * 21.0 + n), 80.0 - 84.0 * rise));
        float away = abs(length(p - middle) - 1.6 - mod(n, 2.0));
        if (away < 0.55) colour = vec3(0.82, 0.96, 1.0);
    }
    // Gravel
    if (p.y > 91.0 + 1.5 * sin(p.x * 0.11)) {
        float stone = pick(floor(p.x / 2.0) + 57.0 * floor(p.y / 2.0));
        colour = stone < 0.3 ? vec3(0.86, 0.66, 0.42) : stone < 0.65 ? vec3(0.70, 0.48, 0.34) : stone < 0.93 ? vec3(0.95, 0.80, 0.56) : vec3(0.98, 0.45, 0.50);
    }
    return clamp(colour, 0.0, 1.0);
}

/** Turns a colour's red, green and blue into one another. */
vec3 turnColour(vec3 colour, float angle) {
    vec3 grey = vec3(0.57735);
    return max(vec3(0.0), colour * cos(angle) + cross(grey, colour) * sin(angle) + grey * dot(grey, colour) * (1.0 - cos(angle)));
}

vec3 paint(vec2 at) {
    // The glass bulges a little, so the picture's edges do too
    vec2 outward = at * 2.0 - 1.0;
    outward *= 1.02 + 0.035 * dot(outward.yx, outward.yx);
    vec2 edge = vec2(1.0) - abs(outward);
    float border = smoothstep(0.0, 0.012, min(edge.x, edge.y)) * smoothstep(-0.02, 0.012, edge.x + edge.y - 0.05);
    vec2 place = outward * 0.5 + 0.5;

    // The magnet drags the picture round itself
    vec2 toward = (place - uMagnet) * vec2(1.0, 0.75);
    float near = uPull * exp(-dot(toward, toward) / 0.045);
    float turn = 2.6 * near;
    vec2 bent = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * toward * (1.0 + 0.9 * near);
    vec2 seen = uMagnet + bent / vec2(1.0, 0.75);
    // It shakes from side to side as the stains are cleared
    seen.x += 0.035 * uShake * sin(seen.y * 9.0 + 38.0 * uShakeSeconds);
    seen.y += 0.012 * uShake * sin(31.0 * uShakeSeconds);

    vec3 colour = seen == clamp(seen, vec2(0.0), vec2(1.0)) ? drawTank(seen) : vec3(0.0);
    float stain = max(readGrid(place).r, near);
    colour = turnColour(colour, 4.6 * stain * (1.0 - 0.5 * uShake)) * (1.0 + 0.25 * stain);

    // How many lines ago the beam passed, along lines that lean very slightly
    float line = seen.y * SHOWN;
    float whole = floor(line);
    float passed = mod(uLine - (whole + clamp(seen.x, 0.0, 1.0) * ACROSS), LINES);
    float lit = 1.1 * exp(-passed / 5.0) + 0.42 * exp(-passed / 60.0) + 0.42 * exp(-passed / 190.0) + 0.05;
    colour *= mix(lit, 1.0, uSteady);
    // The dark gaps between the lines, and the spot
    colour *= mix(0.78 + 0.34 * sin(3.14159 * fract(line)), 1.0, min(1.0, 1.4 * near));
    float ahead = uLine - floor(uLine);
    vec2 spot = vec2(ahead / ACROSS, (floor(uLine) + 0.5) / SHOWN);
    vec2 away = (seen - spot) * vec2(800.0, 600.0);
    float glow = uSpot * step(ahead, ACROSS) * step(uLine, SHOWN) * (1.6 * exp(-dot(away, away) / 14.0) + 0.30 * exp(-length(away) / 16.0));
    colour += vec3(0.85, 0.95, 1.0) * glow;
    // A shine on the glass, from the room
    colour += 0.035 * smoothstep(0.9, 0.0, distance(at, vec2(0.22, 0.12)));
    return colour * border;
}
`;
