import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createPixelPicture, spreadColours } from '../../shared';
import { WATERFALL_COLUMNS, WATERFALL_NUMBERS, WATERFALL_ROWS, type WaterfallModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface WaterfallViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch picks out a number. */
    readonly model: WaterfallModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the waterfall by sending its squares to the GPU once, and only ever changing the list of colours. */
export function WaterfallView({ model, width, height }: WaterfallViewBindings): Container {
    const { fall, pool, foam, edge } = WATERFALL_NUMBERS;
    const colourCount = edge.first + 1;
    const picture = createPixelPicture({
        name: 'waterfall', width, height, columns: WATERFALL_COLUMNS, rows: WATERFALL_ROWS, colourCount, numbers: ['uHeld'],
        finish: FINISH,
    });
    picture.setSquares(model.squares);
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: hold, onMoved: hold, onReleased: model.release });
    setRefresh(view, () => {
        const { timeIndex, fallSteps, poolSteps, heldNumber = -1 } = model;
        const colours = PALETTES[timeIndex];
        for (let i = 0; i < colourCount; i++) {
            let from = i;
            // Each colour comes from the number before it, so the bands go down, and the rings spread
            if (i >= fall.first && i < pool.first) from = fall.first + ((i - fall.first - fallSteps + 2 * fall.count) % fall.count);
            else if (i >= pool.first && i < foam.first) from = pool.first + ((i - pool.first - poolSteps + 2 * pool.count) % pool.count);
            else if (i >= foam.first && i < edge.first) from = foam.first + ((i - foam.first + poolSteps) % foam.count);
            picture.setColour(i, colours[from]);
        }
        picture.setNumber('uHeld', heldNumber);
        picture.apply();
    });
    return view;

    function hold(x: number, y: number): void {
        model.hold((x / width) * WATERFALL_COLUMNS, (y / height) * WATERFALL_ROWS);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** While a number is picked out, every other square goes dark. */
const FINISH = `
vec3 finish(vec3 colour, int number, vec2 place) {
    if (uHeld < 0.0 || number == int(uHeld + 0.5)) return colour;
    return mix(vec3(dot(colour, vec3(0.3, 0.59, 0.11))), colour, 0.35) * 0.2;
}
`;

/** The colours for each time of day, in the order of the numbers. */
const PALETTES: readonly (readonly number[])[] = [
    createPalette({
        sky: [0x4d9be0, 0x9ccdf0, 0xf2f6ee], hills: [0x7fa7bd, 0x5d8a94], rock: [0x231f2b, 0x554a50, 0x94806f, 0xdcc49c], leaves: [0x11291f, 0x2a5a2c, 0x5f9636, 0xc2d65a],
        water: [0xffffff, 0xd9f1f8, 0x9bd2ea, 0x5aa6d2, 0x3a7fb6], pool: [0xbfeae6, 0x57b3bd, 0x2f86a3, 0x1f5f86], foam: [0xffffff, 0xcdebf2],
    }),
    createPalette({
        sky: [0x3a2a63, 0xb2527a, 0xffb36b], hills: [0x6f4573, 0x4b3161], rock: [0x150f22, 0x3f2a42, 0x864b50, 0xf09a63], leaves: [0x0d1622, 0x27353a, 0x5d5a3c, 0xd08e4b],
        water: [0xfff0d8, 0xffc79a, 0xd48a9b, 0x8a6197, 0x5a477f], pool: [0xffb98a, 0xb46a88, 0x6a4a83, 0x3f3167], foam: [0xfff3e0, 0xf3b9a0],
    }),
    createPalette({
        sky: [0x050a20, 0x0f2148, 0x2c4a7c], hills: [0x142a4c, 0x0d1d3a], rock: [0x04060f, 0x0f1a30, 0x25395a, 0x6b8bb5], leaves: [0x030a10, 0x0a1e26, 0x173a3b, 0x3f7470],
        water: [0xe8f4ff, 0xa9cdf5, 0x5a8ad0, 0x2c539c, 0x1a3772], pool: [0x8fb9ee, 0x2f5ba2, 0x193a76, 0x0e2450], foam: [0xe6f3ff, 0x8db4e6],
    }),
];

interface PaletteOptions {
    readonly sky: readonly number[];
    readonly hills: readonly number[];
    readonly rock: readonly number[];
    readonly leaves: readonly number[];
    /** From the brightest to the darkest. The colours go there and back again, so that no edge shows as they go round. */
    readonly water: readonly number[];
    readonly pool: readonly number[];
    readonly foam: readonly number[];
}

function createPalette({ sky, hills, rock, leaves, water, pool, foam }: PaletteOptions): number[] {
    const goRound = (stops: readonly number[]): number[] => spreadColours([...stops, ...[...stops].reverse()], 9).slice(0, 8);
    return [
        ...spreadColours(sky, 8), ...spreadColours(hills, 4), ...spreadColours(rock, 8), ...spreadColours(leaves, 8), ...goRound(water), ...goRound(pool), ...spreadColours(foam, 4), 0x0a0a10,
    ];
}
