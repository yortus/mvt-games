import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture, DAYLIGHT_SHADER } from '../../shared';
import type { ValleyFlightModel } from '../models';
import { createLandTexture } from './create-land-texture';
import { createValleyCamera, type Triple } from './create-valley-camera';
import { steerWithPointer } from './steer-with-pointer';
import { setValleyNumbers, VALLEY_NUMBERS, VALLEY_SHADER } from './valley-shader';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ValleyLightViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag steers it. */
    readonly flight: ValleyFlightModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the valley as close to real as it can: a forest of separate trees, clouds with depth to them, and air that the light colours as it passes through. */
export function ValleyLightView({ flight, width, height }: ValleyLightViewBindings): Container {
    const land = createLandTexture(flight.land);
    const picture = createShaderPicture({ name: 'valley-light', width, height, ...VALLEY_NUMBERS, textures: { uLand: land }, fragment: VALLEY_SHADER + DAYLIGHT_SHADER + FRAGMENT });
    const camera = createValleyCamera(flight);
    const eye: Triple = [0, 0, 0];
    picture.setNumber('uShape', width / height);
    picture.view.on('destroyed', () => land.destroy());
    steerWithPointer(picture.view, width, flight);
    setRefresh(picture.view, () => {
        setValleyNumbers(picture, flight, camera, eye);
        picture.apply();
    });
    return picture.view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const float FAR = 230.0;
const float TALLEST_TREE = 1.15;
const float TREE_GAP = 0.52;
const float CLOUD_FOOT = 74.0;
const float CLOUD_TOP = 104.0;

// ---- The sky ----

float noise3(vec3 at) {
    float cell = floor(at.y);
    float part = at.y - cell;
    part = part * part * (3.0 - 2.0 * part);
    vec2 turn = vec2(37.0, 17.0);
    return mix(noise(at.xz + turn * cell), noise(at.xz + turn * (cell + 1.0)), part);
}

float findCloud(vec3 at, bool isFine) {
    float up = (at.y - CLOUD_FOOT) / (CLOUD_TOP - CLOUD_FOOT);
    vec3 place = vec3(at.x + 1.6 * uWind, at.y, at.z + 0.9 * uWind) * 0.028;
    float shape = 0.62 * noise3(place) + 0.26 * noise3(place * 2.6 + 7.0);
    if (isFine) shape += 0.12 * noise3(place * 6.3 + 3.0) + 0.06 * noise3(place * 13.0);
    else shape += 0.09;
    // Flat underneath, and rounded on top
    float room = smoothstep(0.0, 0.16, up) * (1.0 - smoothstep(0.35, 1.0, up));
    return clamp((shape - 1.02 + 0.68 * uCloud + 0.16 * room) * 5.0, 0.0, 1.0) * room;
}

// How much sun gets past the clouds to a place on the ground
float findCloudShade(vec3 at) {
    if (uSun.y < 0.03) return 1.0;
    vec3 over = at + uSun * ((CLOUD_FOOT + 8.0 - at.y) / max(uSun.y, 0.16));
    return 1.0 - 0.82 * smoothstep(0.05, 0.7, findCloud(over, false));
}

vec4 addClouds(vec3 way, float seed) {
    if (way.y < 0.03) return vec4(0.0);
    float from = (CLOUD_FOOT - uEye.y) / way.y;
    float reach = min((CLOUD_TOP - CLOUD_FOOT) / way.y, 150.0);
    float size = reach / 14.0;
    float clear = 1.0;
    vec3 light = vec3(0.0);
    float toSun = dot(way, uSun);
    // Light bends only a little as it passes through a cloud, so the edges near the sun shine
    float shine = 0.42 + 1.9 * pow(max(toSun, 0.0), 10.0) + 0.35 * pow(max(toSun, 0.0), 2.0);
    for (int i = 0; i < 14; i++) {
        vec3 at = uEye + way * (from + size * (float(i) + seed));
        float thick = findCloud(at, true);
        if (thick < 0.01) continue;
        float above = findCloud(at + uSun * 5.0, false) + 0.7 * findCloud(at + uSun * 13.0, false);
        vec3 lit = sunlight * shine * exp(-1.9 * above) * (1.0 - 0.6 * exp(-5.0 * thick)) + skylight * 0.75;
        float kept = exp(-thick * size * 0.16);
        light += clear * (1.0 - kept) * lit;
        clear *= kept;
        if (clear < 0.02) break;
    }
    // Far clouds sink into the haze
    float near = smoothstep(0.03, 0.16, way.y);
    return vec4(mix(findAir(way) * (1.0 - clear), light, near), (1.0 - clear) * near);
}

vec3 findSky(vec3 way, float seed) {
    vec3 colour = findAir(way);
    colour += sunlight * 9.0 * smoothstep(0.99955, 0.99975, dot(way, uSun));
    // Stars come out once the sun has gone
    vec2 spot = way.xz / (way.y + 0.4) * 90.0;
    float star = hash(ivec2(floor(spot)));
    if (star > 0.985) colour += vec3(0.6, 0.7, 0.9) * (1.0 - smoothstep(0.06, 0.30, length(fract(spot) - 0.5))) * (1.0 - smoothstep(-0.05, 0.10, uSun.y)) * (star - 0.985) * 60.0;
    vec4 cloud = addClouds(way, seed);
    return colour * (1.0 - cloud.a) + cloud.rgb;
}

// ---- The land ----

float findForest(vec2 at, float height) {
    float patches = noise(at * 0.075) + 0.45 * noise(at * 0.31);
    return smoothstep(0.52, 0.72, patches) * smoothstep(0.7, 1.8, height) * (1.0 - smoothstep(17.0, 25.0, height + 7.0 * noise(at * 0.19)));
}

// How high the closest tree reaches above the ground here. Each stands at a place of its own in a square, and is a cone
float findTree(vec2 at, float height, out float kind) {
    vec2 square = floor(at / TREE_GAP);
    float best = 0.0;
    kind = 0.0;
    // Nothing much grows on a cliff
    vec2 rise = (vec2(landAt(at + vec2(0.9, 0.0)), landAt(at + vec2(0.0, 0.9))) - height) / 0.9;
    float room = 1.0 - smoothstep(0.7, 1.5, dot(rise, rise));
    if (room <= 0.0) return 0.0;
    for (int i = 0; i < 4; i++) {
        vec2 other = square + vec2(i & 1, i >> 1) - step(fract(at / TREE_GAP), vec2(0.5));
        ivec2 id = ivec2(other);
        float pick = hash(id);
        vec2 foot = (other + 0.25 + 0.5 * vec2(hash(id + 71), hash(id + 133))) * TREE_GAP;
        float grows = findForest(foot, height);
        if (pick > grows * room) continue;
        float tall = TALLEST_TREE * (0.48 + 0.52 * hash(id + 17));
        float off = length(at - foot) / (0.30 * tall);
        float top = tall * (1.0 - off);
        if (top > best) {
            best = top;
            kind = 0.2 + 0.8 * hash(id + 29);
        }
    }
    return best;
}

// Follows a line to the ground, or to the first tree in its way
float findGroundOrTree(vec3 way, float most, out float kind) {
    float t = 1.0;
    float last = 1.0;
    float lastGap = 1.0;
    kind = 0.0;
    for (int i = 0; i < 170; i++) {
        vec3 at = uEye + way * t;
        float ground = landAt(at.xz);
        float gap = at.y - ground;
        bool isAmongTrees = gap < TALLEST_TREE && t < 120.0;
        if (isAmongTrees) gap -= findTree(at.xz, ground, kind);
        if (gap < 0.0) return mix(last, t, lastGap / (lastGap - gap));
        if (t > most || (way.y > 0.0 && at.y > HIGHEST)) return most + 1.0;
        last = t;
        lastGap = gap;
        t += isAmongTrees ? max(gap * 0.30, 0.03 + 0.0022 * t) : max(min(gap * 0.6, max(gap - TALLEST_TREE, 0.12)), 0.04 + 0.004 * t);
    }
    return way.y > 0.0 ? most + 1.0 : t;
}

vec3 addAir(vec3 colour, vec3 way, float far, float shafts) {
    // The air is thicker low in the valley, and more so early and late, when mist lies there
    float mist = mix(0.020, 0.0030, smoothstep(0.0, 0.30, uSun.y)) * (0.2 + 1.6 * uHaze);
    float fall = 0.085;
    float rise = way.y * fall;
    float low = mist * exp(-uEye.y * fall) * (abs(rise) < 1e-4 ? far : (1.0 - exp(-far * rise)) / rise);
    float thick = low + far * (0.0006 + 0.0032 * uHaze);
    vec3 passed = exp(-thick * vec3(0.85, 1.0, 1.22));
    vec3 flat_ = normalize(vec3(way.x, 0.03, way.z));
    vec3 glow = findAir(flat_) * (0.55 + 0.45 * shafts) + sunlight * 0.11 * shafts * pow(max(dot(way, uSun), 0.0), 5.0);
    return colour * passed + glow * (1.0 - passed);
}

vec3 lightLand(vec3 at, vec3 way, float far, float kind, bool isReflected) {
    float ground = landAt(at.xz);
    vec3 normal = landNormal(at.xz, max(0.6, 0.003 * far));
    float open = clamp(0.62 + 0.035 * (ground - landRound(at.xz)), 0.28, 1.0);
    float steep = normal.y;
    float wide = noise(at.xz * 0.13);
    float fine = isReflected ? 0.45 : layers(at.xz * 3.1);
    vec3 own;
    float tree = isReflected ? 0.6 * findForest(at.xz, ground) : kind;
    if (tree > 0.0 && at.y > ground + 0.02 || isReflected && tree > 0.3) {
        own = mix(vec3(0.012, 0.030, 0.012), vec3(0.046, 0.066, 0.018), tree) * (0.75 + 0.5 * wide);
        // Lower branches are in the shade of those above. A tree leans its light a little from the slope that it stands on
        open *= 0.35 + 0.65 * clamp((at.y - ground) / 0.75, 0.0, 1.0);
        normal = normalize(normal + 0.9 * vec3(noise(at.xz * 9.0) - 0.5, 0.25, noise(at.zx * 9.0 + 5.0) - 0.5));
    }
    else {
        // Close by, the ground is rougher than the map of heights can say
        if (!isReflected) {
            float close = 1.0 - smoothstep(20.0, 130.0, far);
            vec2 step_ = vec2(0.09, 0.0);
            float here = layers(at.xz * 2.2);
            normal = normalize(normal + (0.35 + 1.1 * (1.0 - steep)) * (0.35 + 0.65 * close) * vec3(here - layers((at.xz + step_.xy) * 2.2), 0.0, here - layers((at.xz + step_.yx) * 2.2)) / 0.2);
        }
        vec3 grass = mix(vec3(0.075, 0.098, 0.026), vec3(0.165, 0.158, 0.056), 0.6 * wide + 0.5 * fine);
        float bed = noise(vec2(at.y * 1.1 + 3.0 * wide, 0.05 * (at.x + at.z)));
        vec3 rock = mix(vec3(0.105, 0.095, 0.088), vec3(0.245, 0.222, 0.196), 0.55 * fine + 0.45 * bed);
        own = mix(vec3(0.23, 0.20, 0.15), grass, smoothstep(0.15, 0.7, ground + 0.6 * fine));
        own = mix(own, vec3(0.17, 0.145, 0.095), smoothstep(16.0, 27.0, ground + 6.0 * wide));
        own = mix(own, rock, 1.0 - smoothstep(0.56, 0.78, steep + 0.22 * (fine - 0.45)));
        float snow = smoothstep(27.0, 33.0, ground + 9.0 * (wide - 0.5) + 5.0 * (fine - 0.45)) * smoothstep(0.42, 0.60, steep + 0.18 * (fine - 0.45));
        own = mix(own, vec3(0.78, 0.82, 0.88), snow);
    }
    float cloudShade = findCloudShade(at);
    float shade = isReflected ? 0.8 : findShade(at + normal * 0.12 + vec3(0.0, 0.05, 0.0), 14.0, 30);
    vec3 light = sunlight * max(dot(normal, uSun), 0.0) * shade * cloudShade;
    light += skylight * open * (0.55 + 0.45 * normal.y);
    // A little light comes back off the sunny side of the valley
    light += sunlight * vec3(0.035, 0.034, 0.026) * open * max(0.0, uSun.y + 0.2);
    return addAir(own * light * 1.15, way, far, mix(1.0, cloudShade, 0.6));
}

vec3 lightWater(vec3 at, vec3 way, float far, float seed) {
    // Wind ruffles the water in patches, and leaves the rest like glass
    float ruffle = 0.010 + 0.040 * smoothstep(0.45, 0.75, noise(at.xz * 0.16 + 0.12 * uWind));
    vec2 ripple = vec2(noise(at.xz * vec2(2.4, 3.6) + 1.1 * uWind), noise(at.xz * vec2(2.6, 3.3) - 0.9 * uWind + 31.0))
        + 0.6 * vec2(noise(at.zx * 7.3 + 1.7 * uWind), noise(at.zx * 7.9 - 1.5 * uWind + 11.0)) - 0.8;
    vec3 normal = normalize(vec3(ruffle * ripple.x, 1.0, ruffle * ripple.y));
    vec3 back = reflect(way, normal);
    back.y = max(abs(back.y), 0.004);
    float reach = march(at, back, 0.3, 140.0, 56);
    vec3 seen = reach <= 140.0 ? lightLand(at + back * reach, back, reach, 0.0, true) : findSky(back, seed);
    float glance = 0.02 + 0.98 * pow(1.0 - max(-way.y, 0.0), 5.0);
    float depth = max(0.0, -landAt(at.xz));
    vec3 bed = vec3(0.13, 0.115, 0.075) * exp(-depth * vec3(2.3, 1.2, 1.5)) + vec3(0.006, 0.026, 0.028) * (1.0 - exp(-1.4 * depth));
    vec3 light = sunlight * max(uSun.y, 0.0) * findCloudShade(at) + skylight;
    vec3 colour = mix(bed * light, min(seen, vec3(6.0)), glance);
    return addAir(colour, way, far, 1.0);
}

vec3 paint(vec2 screen) {
    readDaylight();
    vec3 way = findWay(screen);
    float seed = hash(ivec2(gl_FragCoord.xy));
    float toWater = way.y < 0.0 ? -uEye.y / way.y : 1e5;
    float most = min(FAR, toWater);
    float kind;
    float far = findGroundOrTree(way, most, kind);
    vec3 colour;
    if (far <= most) colour = lightLand(uEye + way * far, way, far, kind, false);
    else if (toWater < FAR) colour = lightWater(uEye + way * toWater, way, toWater, seed);
    else colour = findSky(way, seed);

    vec2 corner = screen - 0.5;
    return showLight(colour) * (1.0 - 0.35 * dot(corner, corner)) + (seed - 0.5) / 255.0;
}
`;
