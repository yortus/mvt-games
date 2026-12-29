import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { ValleyFlightModel } from '../models';
import { createLandTexture } from './create-land-texture';
import { createValleyCamera, type Triple } from './create-valley-camera';
import { steerWithPointer } from './steer-with-pointer';
import { setValleyNumbers, VALLEY_NUMBERS, VALLEY_SHADER } from './valley-shader';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ValleyWeatherViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag steers it. */
    readonly flight: ValleyFlightModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the valley with haze, soft shadows, and water that reflects it, in the bright colours of the 2000s. */
export function ValleyWeatherView({ flight, width, height }: ValleyWeatherViewBindings): Container {
    const land = createLandTexture(flight.land);
    const picture = createShaderPicture({ name: 'valley-weather', width, height, ...VALLEY_NUMBERS, textures: { uLand: land }, fragment: VALLEY_SHADER + FRAGMENT });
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
const float FAR = 190.0;

float day;

vec3 findSunlight() {
    return mix(vec3(1.0, 0.50, 0.24), vec3(1.0, 0.95, 0.80), day) * smoothstep(-0.05, 0.10, uSun.y);
}

vec3 findHorizon(vec3 way) {
    vec3 low = mix(vec3(0.24, 0.20, 0.36), vec3(0.92, 0.62, 0.42), smoothstep(-0.05, 0.12, uSun.y));
    float toSun = 0.5 + 0.5 * dot(normalize(way.xz), normalize(uSun.xz));
    low = mix(low * vec3(0.72, 0.76, 1.0), low, toSun);
    return mix(low, vec3(0.74, 0.86, 0.96), day);
}

vec3 findSky(vec3 way) {
    float up = max(way.y, 0.0);
    vec3 zenith = mix(vec3(0.10, 0.13, 0.32), vec3(0.16, 0.42, 0.82), day);
    vec3 colour = mix(findHorizon(way), zenith, pow(min(1.0, up * 1.9), 0.55));
    // A flat sheet of cloud, which slides past overhead
    if (way.y > 0.015) {
        vec2 at = way.xz / (way.y + 0.10) * 1.5 + uEye.xz * 0.012 + vec2(0.02, 0.05) * uWind;
        float cloud = smoothstep(0.86 - 0.62 * uCloud, 1.05 - 0.45 * uCloud, 1.07 * layers(at)) * smoothstep(0.015, 0.14, way.y);
        colour = mix(colour, mix(findHorizon(way), vec3(1.0), 0.65 * day), 0.85 * cloud);
    }
    float toSun = max(dot(way, uSun), 0.0);
    colour += findSunlight() * (0.30 * pow(toSun, 18.0) + 0.45 * pow(toSun, 220.0) + smoothstep(0.9988, 0.9992, toSun));
    return colour;
}

// The ground's own colour, from three textures blended by height and slope
vec3 findGround(vec3 at, vec3 normal) {
    float fine = layers(at.xz * 1.7);
    float wide = noise(at.xz * 0.11);
    vec3 grass = mix(vec3(0.20, 0.36, 0.09), vec3(0.42, 0.52, 0.17), fine) * (0.8 + 0.4 * wide);
    vec3 rock = mix(vec3(0.30, 0.26, 0.23), vec3(0.58, 0.52, 0.45), layers(vec2(at.x + at.z, at.y * 3.0) * 0.6));
    vec3 snow = vec3(0.93, 0.96, 1.0) * (0.9 + 0.15 * fine);
    vec3 sand = vec3(0.72, 0.63, 0.45);
    vec3 colour = mix(sand, grass, smoothstep(0.3, 1.4, at.y + fine));
    colour = mix(colour, rock, 1.0 - smoothstep(0.62, 0.80, normal.y + 0.10 * fine));
    return mix(colour, snow, smoothstep(26.0, 34.0, at.y + 8.0 * wide) * smoothstep(0.45, 0.68, normal.y));
}

vec3 addHaze(vec3 colour, vec3 way, float far) {
    float haze = 1.0 - exp(-pow(far * (0.0035 + 0.014 * uHaze), 1.6));
    return mix(colour, findHorizon(way) + 0.25 * findSunlight() * pow(max(dot(way, uSun), 0.0), 8.0), haze);
}

vec3 lightLand(vec3 at, vec3 way, float far, bool isReflected) {
    vec3 normal = landNormal(at.xz, max(0.7, 0.004 * far));
    float open = clamp(0.72 + 0.03 * (at.y - landRound(at.xz)), 0.45, 1.0);
    float shade = isReflected ? 1.0 : findShade(at + normal * 0.15, 9.0, 22);
    vec3 light = findSunlight() * 1.35 * max(dot(normal, uSun), 0.0) * shade + mix(vec3(0.20, 0.22, 0.38), vec3(0.34, 0.42, 0.54), day) * open;
    return addHaze(findGround(at, normal) * light, way, far);
}

vec3 paint(vec2 screen) {
    day = smoothstep(0.02, 0.42, uSun.y);
    vec3 way = findWay(screen);
    float toWater = way.y < 0.0 ? -uEye.y / way.y : 1e5;
    float most = min(FAR, toWater);
    float far = march(uEye, way, 1.0, most, 90);
    vec3 colour;
    if (far <= most) colour = lightLand(uEye + way * far, way, far, false);
    else if (toWater < FAR) {
        vec3 at = uEye + way * toWater;
        // Two sheets of ripples, which slide across each other
        vec2 ripple = vec2(noise(at.xz * 1.3 + 0.7 * uWind), noise(at.xz * 1.3 - 0.6 * uWind + 40.0)) + vec2(noise(at.zx * 3.1 + 1.1 * uWind), noise(at.zx * 3.1 - uWind + 9.0)) - 1.0;
        vec3 normal = normalize(vec3(0.05 * ripple.x, 1.0, 0.05 * ripple.y));
        vec3 back = reflect(way, normal);
        back.y = abs(back.y);
        float reach = march(at, back, 0.4, 90.0, 34);
        vec3 seen = reach <= 90.0 ? lightLand(at + back * reach, back, reach, true) : findSky(back);
        float glance = 0.12 + 0.88 * pow(1.0 - max(-way.y, 0.0), 4.0);
        vec3 deep = mix(vec3(0.07, 0.09, 0.18), vec3(0.06, 0.26, 0.36), day);
        colour = mix(mix(vec3(0.30, 0.42, 0.34) * (0.3 + 0.7 * day), deep, 1.0 - smoothstep(-1.6, 0.0, landAt(at.xz))), seen, glance);
        colour += findSunlight() * 0.9 * pow(max(dot(back, uSun), 0.0), 380.0);
        colour = addHaze(colour, way, toWater);
    }
    else colour = findSky(way);

    // The glare in the lens, which every picture of the time had to have: rings on a line from the sun through the middle
    float ahead = dot(uSun, uForward);
    if (ahead > 0.2 && march(uEye, uSun, 1.0, FAR, 40) > FAR) {
        vec2 sun = vec2(dot(uSun, uRight), dot(uSun, uUp)) / ahead / 0.46;
        vec2 here = vec2((screen.x - 0.5) * uShape, 0.5 - screen.y) * 2.0;
        float strength = (1.0 - smoothstep(0.4 * uShape, 1.3 * uShape, length(sun))) * smoothstep(-0.03, 0.10, uSun.y);
        vec3 rings = vec3(0.0);
        for (int i = 0; i < 6; i++) {
            float along = 0.55 - 0.42 * float(i);
            float size = 0.05 + 0.055 * float((i * 3) % 5);
            float off = length(here - sun * along) / size;
            rings += (0.6 + 0.4 * cos(vec3(0.0, 2.1, 4.2) + 1.7 * float(i))) * (0.35 * (1.0 - smoothstep(0.94, 1.0, off)) + 0.5 * (1.0 - smoothstep(0.0, 0.10, abs(off - 0.95))));
        }
        colour += strength * findSunlight() * (0.13 * rings + 0.16 * exp(-3.2 * length(here - sun)) + 0.10 * exp(-24.0 * abs(here.y - sun.y)) * exp(-1.6 * abs(here.x - sun.x)));
    }
    return min(colour, 1.0);
}
`;
