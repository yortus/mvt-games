import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type CafeWallModel, ROW_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CafeWallViewBindings {
    /** A fixed value. The view reads all of it, and a press lays a ruler on the wall. */
    readonly model: CafeWallModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the wall with a shader, and the ruler on top of it. */
export function CafeWallView({ model, width, height }: CafeWallViewBindings): Container {
    const picture = createShaderPicture({ name: 'cafe-wall', width, height, numbers: ['uMortar', 'uShift'], pairs: ['uSize'], fragment: FRAGMENT });
    picture.setPair('uSize', (ROW_COUNT * width) / height, ROW_COUNT);
    const rowHeight = height / ROW_COUNT;
    const ruler = createRuler(width, rowHeight * 0.55);
    const view = new Container({ children: [picture.view, ruler] });
    view.cursor = 'pointer';
    const layRuler = (_x: number, y: number): void => model.layRuler(y / rowHeight);
    listenToPointer({ target: view, onPressed: layRuler, onMoved: layRuler, onReleased: model.releaseRuler });
    setRefresh(view, () => {
        picture.setNumber('uMortar', model.mortar);
        picture.setNumber('uShift', model.shift);
        picture.apply();
        ruler.visible = model.ruledLine !== undefined;
        // Its top edge lies along the bottom of the mortar
        if (model.ruledLine !== undefined) ruler.y = (model.ruledLine + HALF_MORTAR) * rowHeight;
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Half the thickness of a line of mortar, for a tile that's 1 high. */
const HALF_MORTAR = 0.032;

/** Draws a wooden ruler, with a mark for every tenth of its height. */
function createRuler(width: number, height: number): Graphics {
    const ruler = new Graphics().rect(0, 0, width, height).fill(0xd9a24e).rect(0, height - 2, width, 2).fill({ color: 0x000000, alpha: 0.3 });
    const gap = height / 3;
    for (let i = 1; i * gap < width; i++) ruler.rect(i * gap - 0.5, 0, 1, height * (i % 5 === 0 ? 0.5 : 0.28)).fill(0x4a2f12);
    return ruler;
}

const FRAGMENT = `
const vec3 DARK = vec3(0.085, 0.10, 0.115);
const vec3 PALE = vec3(0.955, 0.935, 0.885);

vec3 paint(vec2 at) {
    vec2 tile = at * uSize;
    float row = floor(tile.y);
    // Two rows shifted one way, and then two shifted back: 0, 1, 2, 1
    float turn = mod(row, 4.0);
    float shifts = turn < 2.5 ? turn : 1.0;
    float across = tile.x + 0.5 + shifts * uShift;
    float pixel = uSize.y * abs(dFdy(at.y));
    // 1 over a pale tile, and 0 over a dark one
    float toEdge = abs(fract(across * 0.5) - 0.5) * 2.0;
    float isPale = clamp(0.5 + (toEdge - 0.5) / pixel, 0.0, 1.0);
    float toLine = abs(tile.y - floor(tile.y + 0.5));
    float isTile = clamp(0.5 + (toLine - ${HALF_MORTAR}) / pixel, 0.0, 1.0);
    return mix(mix(DARK, PALE, uMortar), mix(DARK, PALE, isPale), isTile);
}
`;
