import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { EndlessFloorModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface EndlessFloorViewBindings {
    /** A fixed value. The view reads all of it, and a drag slides the floor. */
    readonly model: EndlessFloorModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws the floor with a shader. It folds each pixel over the edges of the
 * tiles until it's inside the middle one, so it draws only one tile, and
 * counts the folds to tell which colour the pixel's own tile is.
 */
export function EndlessFloorView({ model, width, height }: EndlessFloorViewBindings): Container {
    const radius = Math.min(width, height) * RIM;
    const picture = createShaderPicture({
        name: 'endless-floor', width, height, numbers: ['uSides', 'uTilesAtCorner', 'uPixel'], pairs: ['uA', 'uB', 'uMirror', 'uScale'], fragment: FRAGMENT,
    });
    picture.setPair('uScale', width / radius, height / radius);
    picture.setNumber('uPixel', 1 / radius);
    const view = new Container({ children: [picture.view] });
    view.cursor = 'grab';
    const toFrame = (position: number, size: number): number => (position - size / 2) / radius;
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.hold(toFrame(x, width), toFrame(y, height)),
        onMoved: (x, y) => model.dragTo(toFrame(x, width), toFrame(y, height)),
        onReleased: model.release,
    });
    setRefresh(view, () => {
        const { placement, tiling } = model;
        picture.setPair('uA', placement.aX, placement.aY);
        picture.setPair('uB', placement.bX, placement.bY);
        picture.setPair('uMirror', tiling.mirrorX, tiling.mirrorRadius);
        picture.setNumber('uSides', tiling.sides);
        picture.setNumber('uTilesAtCorner', tiling.tilesAtCorner);
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the rim is from the middle of the picture, as a share of its shorter side. */
const RIM = 0.47;

const FRAGMENT = `
const float PI = 3.14159265;
const vec3 PAPER = vec3(0.94, 0.90, 0.82);
const vec3 INK = vec3(0.10, 0.12, 0.22);

vec2 multiply(vec2 a, vec2 b) {
    return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

/** How far apart two points of the map are on the floor itself. */
float measureFloor(vec2 a, vec2 b) {
    vec2 between = a - b;
    float spread = 2.0 * dot(between, between) / ((1.0 - dot(a, a)) * (1.0 - dot(b, b)));
    return log(1.0 + spread + sqrt(spread * (spread + 2.0)));
}

vec3 paint(vec2 at) {
    vec2 frame = (at - 0.5) * uScale;
    float fromMiddle = length(frame);
    // Where the pixel is on the map
    vec2 z = frame * min(1.0, 0.9995 / max(fromMiddle, 1e-4));
    vec2 top = multiply(uA, z) + uB;
    vec2 bottom = vec2(uB.x * z.x + uB.y * z.y + uA.x, uB.x * z.y - uB.y * z.x - uA.y);
    vec2 place = multiply(top, vec2(bottom.x, -bottom.y)) / dot(bottom, bottom);

    float wedge = 2.0 * PI / uSides;
    float flips = 0.0;
    float edgeFlips = 0.0;
    for (int i = 0; i < 40; i++) {
        float angle = atan(place.y, place.x);
        angle -= wedge * floor(angle / wedge + 0.5);
        place = length(place) * vec2(cos(angle), sin(angle));
        vec2 fromMirror = place - vec2(uMirror.x, 0.0);
        float size = dot(fromMirror, fromMirror);
        if (size >= uMirror.y * uMirror.y) break;
        place = vec2(uMirror.x, 0.0) + fromMirror * uMirror.y * uMirror.y / size;
        flips += 1.0;
        edgeFlips += 1.0;
    }
    if (place.y < 0.0) {
        place.y = -place.y;
        flips += 1.0;
    }

    // How much floor a pixel covers here, which grows without end toward the rim
    float pixel = 2.0 * uPixel / max(1.0 - dot(z, z), 1e-4);
    float corner = PI / uSides;
    float cornerReach = uMirror.x * cos(corner) - sqrt(max(0.0, uMirror.x * uMirror.x * cos(corner) * cos(corner) - 1.0));
    vec2 cornerPlace = cornerReach * vec2(cos(corner), sin(corner));
    float tileReach = measureFloor(vec2(0.0), cornerPlace);
    float fromTile = measureFloor(vec2(0.0), place) / tileReach;
    float fromCorner = measureFloor(cornerPlace, place) / tileReach;
    vec2 fromMirror = place - vec2(uMirror.x, 0.0);
    float edgeBend = (dot(fromMirror, fromMirror) - uMirror.y * uMirror.y) / (uMirror.y * (1.0 - dot(place, place)));
    float fromEdge = log(edgeBend + sqrt(edgeBend * edgeBend + 1.0));
    float soft = pixel / tileReach;

    // Four tiles at each corner can take turns at two colours. Three can't, so those tiles are all alike
    float isOther = uTilesAtCorner > 3.5 ? mod(edgeFlips, 2.0) : 0.0;
    vec3 ground = mix(vec3(0.13, 0.33, 0.42), vec3(0.88, 0.83, 0.72), isOther);
    vec3 petal = mix(vec3(0.95, 0.72, 0.32), vec3(0.76, 0.29, 0.21), isOther);
    vec3 heart = mix(vec3(0.76, 0.29, 0.21), vec3(0.13, 0.33, 0.42), isOther);
    float angle = atan(place.y, place.x) / corner;
    float bend = 0.5 + 0.5 * cos(PI * angle);
    float petalReach = 0.30 + 0.42 * (1.0 - pow(1.0 - bend, 0.55));
    // Half of each petal, and of each tile, is in the shade, as if it were folded along its middle
    float shade = 0.90 + 0.10 * mod(flips, 2.0);
    vec3 colour = ground * shade;
    colour = mix(heart * shade, colour, smoothstep(-soft, soft, fromCorner - 0.20));
    colour = mix(ground, colour, smoothstep(-soft, soft, fromCorner - 0.09));
    colour = mix(petal * (0.82 + 0.18 * mod(flips, 2.0)), colour, smoothstep(-soft, soft, fromTile - petalReach));
    colour = mix(ground, colour, smoothstep(-soft, soft, fromTile - 0.24));
    colour = mix(heart, colour, smoothstep(-soft, soft, fromTile - 0.17));
    colour = mix(INK, colour, smoothstep(-pixel, pixel, fromEdge - 0.018));
    // Where a pixel covers a whole tile, it takes the colour of them all together
    colour = mix(colour, vec3(0.46, 0.42, 0.38), smoothstep(0.35, 1.6, soft));

    float rim = 1.0 - fromMiddle;
    colour = mix(colour, INK, smoothstep(uPixel, -uPixel, rim));
    return mix(PAPER, colour, smoothstep(-uPixel, uPixel, rim + 0.012));
}
`;
