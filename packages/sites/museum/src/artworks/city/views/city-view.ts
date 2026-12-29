import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture, NOISE_SHADER } from '../../shared';
import type { CityModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CityViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag looks round. */
    readonly model: CityModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the city with a shader. For each pixel, it steps from block to block until it meets a building. */
export function CityView({ model, width, height }: CityViewBindings): Container {
    const { view, setNumber, setPair, apply } = createShaderPicture({
        name: 'city', width, height, numbers: ['uShape', 'uHeading', 'uLit', 'uTraffic', 'uSeconds'], pairs: ['uEye', 'uCut'], fragment: NOISE_SHADER + FRAGMENT,
    });
    setNumber('uShape', width / height);
    view.cursor = 'pointer';
    let lastX = 0;
    listenToPointer({
        target: view,
        onPressed: (x) => { lastX = x; },
        onMoved: (x) => {
            // The city moves with the hand
            model.turnBy(((lastX - x) / height) * 0.9);
            lastX = x;
        },
    });
    setRefresh(view, () => {
        setNumber('uHeading', model.heading);
        setNumber('uLit', model.litShare);
        setNumber('uTraffic', model.traffic);
        setNumber('uSeconds', model.seconds);
        setPair('uEye', model.x, model.z);
        setPair('uCut', model.darkReach, model.lightReach);
        apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const float EYE_HEIGHT = 2.05;
const float FAR = 58.0;
// Half of a street's width. The rest of a block is building
const float STREET = 0.17;
const float FLOOR = 0.042;

// How high a building is. The middles of town are taller
float findTop(ivec2 block) {
    float town = noise(vec2(block) * 0.13 + 3.7);
    float pick = hash(block + 501);
    float tall = 0.16 + 0.30 * pick + 1.45 * smoothstep(0.52, 0.86, town) * pick * pick;
    return floor(tall / FLOOR) * FLOOR;
}

// How much power a block has, from 0 to 1. A cut spreads block by block, and so does its end
float findPower(vec2 block) {
    if (uCut.x <= 0.0) return 1.0;
    float far = length(block - uEye) + 5.0 * hash(ivec2(floor(block / 3.0)));
    float cut = smoothstep(far, far + 1.2, uCut.x);
    float back = uCut.y <= 0.0 ? 0.0 : smoothstep(far, far + 1.2, uCut.y);
    return 1.0 - cut * (1.0 - back);
}

// The lit windows of a wall. Each one has a bedtime of its own
vec3 findWindows(vec2 at, ivec2 block, int side, float pixel, float power) {
    float style = hash(block + 77);
    vec2 size = vec2(mix(0.034, 0.062, style), FLOOR);
    vec2 place = at / size;
    ivec2 id = ivec2(floor(place));
    vec2 part = fract(place);
    float bed = hash(id * ivec2(3, 7) + block * 131 + side * 977);
    // Offices keep whole floors lit
    if (style > 0.72) bed = mix(bed, hash(ivec2(id.y, side) + block * 57), 0.75);
    // Those who are up all night have the lowest numbers
    float lit = 1.0 - smoothstep(0.0, 0.03, bed - uLit * (0.75 + 0.5 * hash(block + 9)));
    float tint = hash(id + block * 19 + side);
    vec3 warm = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.86, 0.62), tint);
    if (style > 0.72) warm = mix(warm, vec3(0.78, 0.92, 1.0), 0.8);
    if (tint > 0.965) warm = vec3(0.35, 0.55, 1.0);
    vec2 edge = vec2(pixel) / size;
    vec2 frame = smoothstep(vec2(0.16) - edge, vec2(0.16) + edge, part) * (1.0 - smoothstep(vec2(0.80) - edge, vec2(0.80) + edge, part));
    float bright = 0.45 + 0.75 * hash(id + block * 7);
    vec3 one = warm * lit * bright * frame.x * frame.y;
    // From far off, the windows run together
    vec3 many = mix(vec3(1.0, 0.76, 0.46), vec3(0.85, 0.93, 1.0), step(0.72, style)) * uLit * 0.36;
    return mix(one, many, smoothstep(0.35, 1.3, edge.y)) * power;
}

// Cars on one street: a light every so often, all rolling the same way on each side
vec3 findCars(float along, float across, int street, float pixel) {
    float lane = across > 0.0 ? 1.0 : -1.0;
    float side = abs(across) - 0.052;
    float speed = lane * (0.30 + 0.10 * hash(ivec2(street, 5)));
    float place = (along - speed * uSeconds) * 5.0;
    float id = floor(place);
    float drives = step(hash(ivec2(int(id), street * 2 + int(lane))), 0.62 * uTraffic + 0.02);
    float off = (fract(place) - 0.3 - 0.4 * hash(ivec2(int(id), street + 900))) / 5.0;
    float size = 0.011 + 0.7 * pixel;
    float spot = exp(-(off * off + side * side * 2.0) / (size * size));
    // The lamps ahead of a car light the road, too
    float beam = exp(-abs(side) * 34.0) * smoothstep(0.0, 0.02, off * lane) * exp(-max(off * lane, 0.0) * 13.0);
    return drives * vec3(spot, beam, lane);
}

vec3 findStreet(vec2 at, float far, float power) {
    vec2 block = floor(at);
    vec2 part = fract(at) - 0.5;
    // Street lamps, on every corner and half way along
    float pixel = far * 0.0016;
    vec2 near = abs(part);
    vec2 lampOff = vec2(0.5 - near.x, min(0.5 - near.y, near.y));
    vec2 otherOff = vec2(min(0.5 - near.x, near.x), 0.5 - near.y);
    float pool = exp(-dot(lampOff, lampOff) * 60.0) + exp(-dot(otherOff, otherOff) * 60.0);
    vec3 colour = vec3(0.010, 0.012, 0.020) + vec3(1.0, 0.56, 0.22) * 0.20 * pool * power;
    // Which street this is, if it's one, and how far across it
    vec2 middle = floor(at + 0.5);
    vec2 across = at - middle;
    vec3 cars = vec3(0.0);
    if (abs(across.x) < STREET) cars = findCars(at.y, across.x, int(middle.x), pixel);
    else if (abs(across.y) < STREET) cars = findCars(at.x, across.y, int(middle.y) + 5000, pixel);
    // Those that come this way show white lamps, and the rest show red ones
    vec2 view = at - uEye;
    float toward = abs(across.x) < STREET ? -sign(view.y) * cars.z : -sign(view.x) * cars.z;
    colour += toward > 0.0 ? vec3(1.0, 0.93, 0.80) * (1.9 * cars.x + 0.22 * cars.y) : vec3(1.0, 0.09, 0.05) * 1.2 * cars.x + vec3(1.0, 0.93, 0.80) * 0.10 * cars.y;
    return colour;
}

vec3 findNight(vec3 way) {
    float up = max(way.y, 0.0);
    float town = findPower(uEye + way.xz * 26.0);
    vec3 colour = mix(vec3(0.030, 0.036, 0.075), vec3(0.005, 0.008, 0.026), pow(up, 0.45));
    // The city lights the air over it, and that hides most of the stars
    float glow = town * (0.35 + 0.65 * uLit);
    colour += vec3(0.30, 0.15, 0.075) * glow * exp(-7.0 * up);
    vec2 sky = way.xz / (up + 0.35);
    float band = exp(-14.0 * pow(sky.y * 0.6 - sky.x * 0.8 + 0.35, 2.0));
    vec3 stars = vec3(0.0);
    for (int i = 0; i < 2; i++) {
        vec2 at = sky * (46.0 + 50.0 * float(i));
        ivec2 id = ivec2(floor(at));
        float pick = hash(id + 40 * i);
        vec2 off = fract(at) - 0.25 - 0.5 * vec2(hash(id + 3), hash(id + 8));
        stars += step(0.90 - 0.10 * band, pick) * exp(-dot(off, off) * 170.0) * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), hash(id + 21)) * (0.3 + 0.7 * hash(id + 60));
    }
    float dark = 1.0 - 0.93 * town;
    return colour + dark * smoothstep(0.015, 0.12, way.y) * (stars * 1.3 + band * vec3(0.10, 0.10, 0.15) * layers(sky * 4.0));
}

vec3 paint(vec2 screen) {
    vec2 at = vec2((screen.x - 0.5) * uShape, 0.36 - screen.y);
    vec3 way = normalize(vec3(at.x * cos(uHeading) + sin(uHeading), at.y, cos(uHeading) - at.x * sin(uHeading)));
    vec3 eye = vec3(uEye.x, EYE_HEIGHT, uEye.y);
    vec3 night = findNight(way);
    vec3 colour = night;
    float far = FAR;

    // Step from block to block, along the line
    ivec2 block = ivec2(floor(eye.xz));
    vec2 turn = 1.0 / max(abs(way.xz), 1e-5);
    vec2 next = (step(0.0, way.xz) + vec2(block) - eye.xz) * sign(way.xz) * turn;
    ivec2 onward = ivec2(sign(way.xz));
    float ground = way.y < 0.0 ? -eye.y / way.y : 1e5;
    float enter = 0.0;
    for (int i = 0; i < 100; i++) {
        float leave = min(next.x, next.y);
        if (enter > min(FAR, ground) || way.y >= 0.0 && eye.y + way.y * enter > 1.95) break;
        float top = findTop(block);
        // A tower steps in, part of the way up
        for (int part = 0; part < 2; part++) {
            float inset = part == 0 ? STREET : STREET + 0.10 + 0.08 * hash(block + 33);
            float roof = part == 0 ? (top > 0.75 ? floor(top * 0.62 / FLOOR) * FLOOR : top) : top;
            if (part == 1 && top <= 0.75) break;
            vec3 low = vec3(vec2(block) + inset, 0.0).xzy;
            vec3 high = vec3(vec2(block) + 1.0 - inset, roof).xzy;
            vec3 a = (low - eye) / way;
            vec3 b = (high - eye) / way;
            vec3 nearest = min(a, b);
            vec3 farthest = max(a, b);
            float hit = max(max(nearest.x, nearest.y), nearest.z);
            if (hit > min(min(farthest.x, farthest.y), farthest.z) || hit < 0.0 || hit >= far) continue;
            far = hit;
            vec3 spot = eye + way * hit;
            float power = findPower(vec2(block));
            float pixel = hit * 0.0016;
            if (hit == nearest.y) {
                // A roof, with a few things on it that catch the light
                float stuff = step(0.72, hash(ivec2(floor(spot.xz * 14.0))));
                colour = vec3(0.012, 0.014, 0.024) * (1.0 + 1.3 * stuff);
                // A red lamp on the tallest, for aircraft
                vec2 off = fract(spot.xz) - 0.5;
                if (roof > 1.0) colour += vec3(1.0, 0.06, 0.03) * exp(-dot(off, off) * 900.0) * (0.5 + 0.5 * sin(uSeconds * 1.6 + 6.0 * hash(block))) * 2.0 * power;
            }
            else {
                bool isX = hit == nearest.x;
                int side = isX ? 1 : 2;
                float glowBelow = exp(-spot.y * 9.0);
                colour = vec3(0.016, 0.018, 0.030) * (isX ? 0.7 : 1.0) + vec3(1.0, 0.56, 0.22) * 0.055 * glowBelow * power;
                colour += findWindows(vec2(isX ? spot.z : spot.x, spot.y) - vec2(isX ? block.y : block.x, 0) - vec2(inset, 0.0), block + part * 311, side, pixel, power);
                // Shops along the street
                if (spot.y < FLOOR) colour += mix(vec3(1.0, 0.75, 0.45), sweep(hash(block + side), vec3(0.0, 0.33, 0.67)), 0.45) * 0.55 * step(0.45, hash(block + side * 3)) * power * (0.3 + 0.7 * uLit);
            }
        }
        if (far < leave) break;
        enter = leave;
        if (next.x < next.y) {
            next.x += turn.x;
            block.x += onward.x;
        }
        else {
            next.y += turn.y;
            block.y += onward.y;
        }
    }
    if (ground < far) {
        far = ground;
        vec2 spot = (eye + way * ground).xz;
        colour = findStreet(spot, ground, findPower(floor(spot)));
    }
    // The far streets sink into the glow
    float haze = 1.0 - exp(-pow(far / 24.0, 1.7));
    colour = mix(colour, night, far >= FAR ? 1.0 : haze);
    colour = 1.0 - exp(-1.75 * colour);
    return pow(colour, vec3(1.0 / 1.9)) + (hash(ivec2(gl_FragCoord.xy)) - 0.5) / 255.0;
}
`;
