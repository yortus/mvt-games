import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture, NOISE_SHADER } from '../../shared';
import type { PlanetModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PlanetViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag turns it. */
    readonly model: PlanetModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the planet with a shader, from the same few layers of random numbers for its land, its colours and its clouds. */
export function PlanetView({ model, width, height }: PlanetViewBindings): Container {
    const { view, setNumber, setPair, setTriple, apply } = createShaderPicture({
        name: 'planet', width, height, numbers: ['uShape', 'uSea', 'uSeconds'], pairs: ['uTurn'], triples: ['uPlace'], fragment: NOISE_SHADER + FRAGMENT,
    });
    setNumber('uShape', width / height);
    view.cursor = 'pointer';
    let lastX = 0;
    let lastY = 0;
    const letGo = (): void => {
        model.isHeld = false;
    };
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            model.isHeld = true;
            lastX = x;
            lastY = y;
        },
        onMoved: (x, y) => {
            model.turnBy(((x - lastX) / height) * 2.6, ((y - lastY) / height) * 2.6);
            lastX = x;
            lastY = y;
        },
        onReleased: letGo,
    });
    setRefresh(view, () => {
        setPair('uTurn', model.turn, model.tip);
        setTriple('uPlace', model.place);
        setNumber('uSea', model.seaLevel);
        setNumber('uSeconds', model.seconds);
        apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const float RADIUS = 0.36;
const vec3 SUN = vec3(-0.62, 0.42, 0.66);

float pick3(ivec3 cell) {
    return hash(cell.xy + cell.z * ivec2(57, 113));
}

float noise3(vec3 at) {
    vec3 cell = floor(at);
    vec3 part = at - cell;
    part = part * part * part * (part * (part * 6.0 - 15.0) + 10.0);
    ivec3 c = ivec3(cell);
    vec4 near = vec4(pick3(c), pick3(c + ivec3(1, 0, 0)), pick3(c + ivec3(0, 1, 0)), pick3(c + ivec3(1, 1, 0)));
    vec4 far = vec4(pick3(c + ivec3(0, 0, 1)), pick3(c + ivec3(1, 0, 1)), pick3(c + ivec3(0, 1, 1)), pick3(c + ivec3(1, 1, 1)));
    vec4 flat4 = mix(near, far, part.z);
    vec2 level = mix(flat4.xy, flat4.zw, part.y);
    return mix(level.x, level.y, part.x);
}

float layers3(vec3 at, int count) {
    float sum = 0.0;
    float strength = 0.5;
    for (int i = 0; i < count; i++) {
        sum += strength * noise3(at);
        // Turned a little for each layer, so that their grids never line up
        at = mat3(1.60, 0.96, -0.72, -1.20, 1.28, -0.96, 0.0, 1.20, 1.60) * at + 11.3;
        strength *= 0.5;
    }
    return sum;
}

// The height of the land, from about 0 to 1
float findLand(vec3 on, int count) {
    vec3 at = on * 1.55 + uPlace;
    vec3 bend = vec3(noise3(at * 1.4 + 5.0), noise3(at * 1.4 + 19.0), noise3(at * 1.4 + 33.0)) - 0.5;
    float wide = layers3(at + 0.75 * bend, count);
    float ridge = 1.0 - abs(2.0 * noise3(at * 2.7 + bend) - 1.0);
    return clamp(1.75 * (wide - 0.24) + 0.16 * ridge * ridge * smoothstep(0.45, 0.62, wide), 0.0, 1.0);
}

float findClouds(vec3 on) {
    vec3 at = on * vec3(2.1, 3.4, 2.1) + uPlace * 0.7 + vec3(0.016, 0.0, 0.010) * uSeconds;
    float curl = noise3(at * 0.9 + 8.0) * 5.0;
    at += 0.55 * vec3(cos(curl), 0.4 * sin(curl * 1.3), sin(curl));
    return smoothstep(0.50, 0.72, layers3(at, 5) + 0.05);
}

vec3 toWorld(vec3 at) {
    float cosTip = cos(uTurn.y);
    float sinTip = sin(uTurn.y);
    at = vec3(at.x, at.y * cosTip + at.z * sinTip, at.z * cosTip - at.y * sinTip);
    float cosTurn = cos(uTurn.x);
    float sinTurn = sin(uTurn.x);
    return vec3(at.x * cosTurn - at.z * sinTurn, at.y, at.z * cosTurn + at.x * sinTurn);
}

vec3 findStars(vec2 at) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 2; i++) {
        vec2 place = at * (26.0 + 34.0 * float(i));
        ivec2 id = ivec2(floor(place));
        vec2 off = fract(place) - 0.2 - 0.6 * vec2(hash(id + 3), hash(id + 9));
        float bright = hash(id + 90 * i);
        sum += step(0.86, bright) * exp(-dot(off, off) * (120.0 + 300.0 * hash(id + 5))) * mix(vec3(0.65, 0.78, 1.0), vec3(1.0, 0.82, 0.62), hash(id + 31)) * (0.2 + 0.8 * hash(id + 44));
    }
    return sum + vec3(0.012, 0.011, 0.026) * pow(layers(at * 2.4 + 4.0), 2.0);
}

vec3 paint(vec2 screen) {
    vec2 at = vec2((screen.x - 0.5) * uShape, 0.5 - screen.y) / RADIUS;
    float off = length(at);
    vec3 sun = normalize(SUN);
    // The air shines past the edge, on the sunny side
    float sunny = clamp(dot(normalize(vec3(at, 0.25)), sun) * 0.75 + 0.35, 0.0, 1.0);
    vec3 colour = findStars(at) * smoothstep(1.0, 1.03, off);
    colour += vec3(0.24, 0.52, 1.0) * sunny * sunny * 0.95 * exp(-max(off - 1.0, 0.0) * 17.0) * step(1.0, off);
    float pixel = fwidth(off);
    if (off < 1.0 + pixel) {
        vec3 normal = vec3(at, sqrt(max(0.0, 1.0 - off * off)));
        normal = normalize(normal);
        vec3 on = toWorld(normal);
        float height = findLand(on, 7);
        float sea = mix(0.18, 0.78, uSea);
        float above = (height - sea) / (1.0 - sea);
        // How the land slopes, felt out along the picture's own two directions
        const float REACH = 0.006;
        vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), normal));
        vec3 up = cross(normal, right);
        float slopeX = findLand(toWorld(normalize(normal + right * REACH)), 7) - height;
        float slopeY = findLand(toWorld(normalize(normal + up * REACH)), 7) - height;
        bool isLand = above > 0.0;
        vec3 bumpy = isLand ? normalize(normal - (right * slopeX + up * slopeY) * 0.085 / REACH) : normal;

        // Warm at the middle, cold at the poles, and colder higher up
        float cold = abs(on.y) + 0.10 * (layers3(on * 5.0 + 3.0, 3) - 0.45) * 2.0 + 0.55 * max(above, 0.0);
        float wet = layers3(on * 2.3 + uPlace + 40.0, 4);
        vec3 ground = mix(vec3(0.42, 0.31, 0.15), vec3(0.070, 0.150, 0.045), smoothstep(0.36, 0.54, wet + 0.25 * (cold - 0.35)));
        ground = mix(ground, vec3(0.17, 0.16, 0.10), smoothstep(0.52, 0.70, cold));
        ground = mix(ground, vec3(0.20, 0.165, 0.135), smoothstep(0.24, 0.50, above));
        ground = mix(vec3(0.50, 0.43, 0.27), ground, smoothstep(0.0, 0.035, above));
        ground = mix(ground, vec3(0.80, 0.85, 0.90), smoothstep(0.80, 0.90, cold));
        vec3 water = mix(vec3(0.020, 0.150, 0.190), vec3(0.004, 0.022, 0.075), smoothstep(0.0, 0.16, -above));
        water = mix(water, vec3(0.72, 0.80, 0.88), smoothstep(0.88, 0.93, abs(on.y) + 0.12 * (layers3(on * 7.0, 3) - 0.45)));
        colour = isLand ? ground : water;

        float clouds = findClouds(on);
        float over = findClouds(toWorld(normalize(normal + sun * 0.030)));
        float light = max(dot(bumpy, sun), 0.0) * smoothstep(-0.05, 0.20, dot(normal, sun));
        colour *= (2.9 * light * (1.0 - 0.6 * over) + 0.012);
        if (!isLand) {
            vec3 halfway = normalize(sun + vec3(0.0, 0.0, 1.0));
            colour += vec3(1.0, 0.86, 0.66) * (0.65 * pow(max(dot(normal, halfway), 0.0), 150.0) + 0.10 * pow(max(dot(normal, halfway), 0.0), 16.0)) * (1.0 - over);
        }
        float cloudLight = smoothstep(-0.12, 0.75, dot(normal, sun));
        // Clouds redden where the sun is setting
        vec3 cloudColour = mix(vec3(1.0, 0.45, 0.22), vec3(1.0), smoothstep(0.05, 0.40, cloudLight)) * cloudLight * 1.75;
        colour = mix(colour, cloudColour + 0.006, clouds * 0.92);
        // Looking along the air near the edge, there's more of it in the way
        float edge = pow(1.0 - normal.z, 2.6);
        float dayAir = smoothstep(-0.18, 0.55, dot(normal, sun));
        colour = mix(colour, vec3(0.24, 0.50, 1.0) * 1.15 * dayAir, 0.80 * edge + 0.07 * dayAir);
        colour *= 1.0 - smoothstep(1.0 - pixel, 1.0 + pixel, off) * 0.4;
    }
    colour = 1.0 - exp(-1.25 * colour);
    return pow(colour, vec3(1.0 / 2.2)) + (hash(ivec2(gl_FragCoord.xy)) - 0.5) / 255.0;
}
`;
