import { Container, Graphics, Text } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { SameGreyModel } from '../models';
import { createFloorCamera, type Vector } from './floor-camera';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SameGreyViewBindings {
    /** A fixed value. The view reads all of it, and a drag moves one of the tiles. */
    readonly model: SameGreyModel;
    /** The picture is square. */
    readonly size: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws a floor of dark and pale tiles, with a ball on it that casts a soft
 * shadow. A shader draws all of that. The two marked tiles are drawn again
 * over the top, each in one flat grey, so that the visitor can lift them.
 */
export function SameGreyView({ model, size }: SameGreyViewBindings): Container {
    const picture = createShaderPicture({ name: 'same-grey', width: size, height: size, fragment: FRAGMENT });
    const middles = MARKED_TILES.map(([column, row]) => CAMERA.project(column + 0.5, row + 0.5));
    const tiles = MARKED_TILES.map(([column, row], i) => {
        const outline = [[0, 0], [1, 0], [1, 1], [0, 1]].flatMap(([x, z]) => {
            const [cornerX, cornerY] = CAMERA.project(column + x, row + z);
            return [(cornerX - middles[i][0]) * size, (cornerY - middles[i][1]) * size];
        });
        const letter = new Text({
            text: i === 0 ? 'A' : 'B', anchor: 0.5, resolution: 2, style: { fontFamily: 'system-ui, sans-serif', fontSize: size * 0.042, fontWeight: '600', fill: 0x24262b },
        });
        return new Container({ children: [new Graphics().poly(outline).fill(GREY), letter] });
    });
    const bar = new Graphics();
    const view = new Container({ children: [picture.view, bar, ...tiles] });
    view.cursor = 'grab';
    let lastX = 0;
    let lastY = 0;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            lastX = x;
            lastY = y;
            const tile = findTileUnder(x, y);
            if (tile !== undefined) model.lift(tile);
        },
        onMoved: (x, y) => {
            model.moveBy((x - lastX) / size, (y - lastY) / size);
            lastX = x;
            lastY = y;
        },
        onReleased: model.release,
    });
    setRefresh(view, () => {
        for (let i = 0; i < tiles.length; i++) tiles[i].position.set(findX(i), findY(i));
        bar.visible = model.isJoined;
        if (model.isJoined) bar.clear().moveTo(findX(0), findY(0)).lineTo(findX(1), findY(1)).stroke({ color: GREY, width: size * 0.055 });
    });
    return view;

    // Where the middle of a tile is, in pixels
    function findX(tile: number): number {
        return (middles[tile][0] + model.offsets[tile * 2]) * size;
    }

    function findY(tile: number): number {
        return (middles[tile][1] + model.offsets[tile * 2 + 1]) * size;
    }

    /** Returns the marked tile that's closest to the pointer, if it's on it or nearly so. */
    function findTileUnder(x: number, y: number): number | undefined {
        let nearest: number | undefined;
        let least = size * 0.1;
        for (let i = 0; i < tiles.length; i++) {
            const distance = Math.hypot(findX(i) - x, findY(i) - y);
            if (distance >= least) continue;
            least = distance;
            nearest = i;
        }
        return nearest;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** What both marked tiles are painted, as a share of white, and as a colour. A dark tile in the light is this grey, and so is a pale one in the shadow. */
const GREY_LEVEL = 0x74;
const GREY = GREY_LEVEL * 0x010101;
const PALE_LEVEL = 0xd2;

const CAMERA = createFloorCamera({ turn: 1.12, tilt: 0.86, distance: 12, focus: 1.62 });
/** The dark tile in the light, and the pale one in the shadow, by column and row. */
const MARKED_TILES: readonly (readonly [column: number, row: number])[] = [[-1, 3], [1, 0]];
/** The ball, by the middle of its foot, and its size. */
const BALL: Vector = [-1.15, 1.45, -0.95];
/** The way to the light. */
const LIGHT: Vector = [-0.68, 0.62, -0.39];

function toGlsl(vector: Vector): string {
    return `vec3(${vector.map((each) => each.toFixed(5)).join(', ')})`;
}

const FRAGMENT = `
const vec3 PLACE = ${toGlsl(CAMERA.place)};
const vec3 FORWARD = ${toGlsl(CAMERA.forward)};
const vec3 RIGHT = ${toGlsl(CAMERA.right)};
const vec3 UP = ${toGlsl(CAMERA.up)};
const float FOCUS = ${CAMERA.focus.toFixed(4)};
const vec3 BALL = ${toGlsl(BALL)};
const vec3 LIGHT = ${toGlsl(LIGHT)};
const float GREY = ${GREY_LEVEL}.0 / 255.0;
const float PALE = ${PALE_LEVEL}.0 / 255.0;

float findShade(vec3 at) {
    // How far the ray to the light passes from the middle of the ball
    vec3 light = normalize(LIGHT);
    vec3 off = BALL - at;
    float away = length(off - light * dot(off, light));
    return mix(GREY / PALE, 1.0, smoothstep(0.86 * BALL.y, 1.16 * BALL.y, away));
}

vec3 look(vec2 at) {
    vec3 ray = normalize(FORWARD + (at.x - 0.5) / FOCUS * RIGHT - (at.y - 0.5) / FOCUS * UP);
    vec3 off = PLACE - BALL;
    float b = dot(off, ray);
    float inside = b * b - dot(off, off) + BALL.y * BALL.y;
    if (inside > 0.0) {
        vec3 normal = normalize(PLACE + ray * (-b - sqrt(inside)) - BALL);
        float lit = max(0.0, dot(normal, normalize(LIGHT)));
        // Light from the floor reaches the underside
        float low = 0.5 - 0.5 * normal.y;
        vec3 colour = vec3(0.80, 0.27, 0.13) * (0.36 + 0.80 * lit + 0.26 * low);
        float shine = max(0.0, dot(reflect(ray, normal), normalize(LIGHT)));
        return colour + 0.35 * pow(shine, 40.0);
    }
    vec3 floorAt = PLACE + ray * (-PLACE.y / ray.y);
    vec2 tile = floor(floorAt.xz);
    float isPale = mod(tile.x + tile.y, 2.0) < 0.5 ? 0.0 : 1.0;
    return vec3(mix(GREY, PALE, isPale) * findShade(floorAt));
}

vec3 paint(vec2 at) {
    // Four looks for each pixel, so the tiles have clean edges
    vec2 pixel = 0.25 * vec2(dFdx(at.x), dFdy(at.y));
    return 0.25 * (look(at + pixel) + look(at - pixel) + look(at + vec2(pixel.x, -pixel.y)) + look(at + vec2(-pixel.x, pixel.y)));
}
`;
