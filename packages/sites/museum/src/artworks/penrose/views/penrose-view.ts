import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import type { PenroseModel } from '../models';
import { createTilesPicture } from './create-tiles-picture';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PenroseViewBindings {
    /** A fixed value. The view reads nearly all of it, and a press changes the tiling from there. */
    readonly model: PenroseModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the floor in glazed tile. As it changes, the old tiles turn and shrink away, and the new ones grow in their place. */
export function PenroseView({ model, width, height }: PenroseViewBindings): Container {
    const oldPicture = createTilesPicture();
    const picture = createTilesPicture();
    const grout = new Graphics().rect(0, 0, width, height).fill(0x151d2b);
    const floor = new Container({ children: [oldPicture.view, picture.view], x: width / 2, y: height / 2, scale: TILE_EDGE });
    const view = new Container({ children: [grout, floor] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            // Back through the floor's turn
            const cos = Math.cos(model.turn);
            const sin = Math.sin(model.turn);
            const across = (x - width / 2) / TILE_EDGE;
            const down = (y - height / 2) / TILE_EDGE;
            model.touch(across * cos + down * sin, down * cos - across * sin);
        },
    });
    // Presentation state: a gleam that passes over the glaze
    let gleam = 0;
    let drawnVersion = -1;
    const reach = computeFloorRadius(width, height);

    setUpdate(view, (deltaMs) => {
        gleam = (gleam + deltaMs / GLEAM_MS) % 1;
    });
    setRefresh(view, () => {
        const { version, spread, spreadX, spreadY, gaps } = model;
        if (version !== drawnVersion) {
            drawnVersion = version;
            oldPicture.setTiles(model.oldPart);
            picture.setTiles(model.part);
        }
        floor.rotation = model.turn;
        oldPicture.view.visible = spread < 1;
        for (let i = 0; i < 2; i++) {
            const each = i === 0 ? oldPicture : picture;
            each.setNumber('uIsOld', i === 0 ? 1 : 0);
            // A change that starts at the rim has the whole width of the floor to cross
            each.setNumber('uSpread', spread * (reach + Math.sqrt(spreadX * spreadX + spreadY * spreadY) + EDGE_OF_CHANGE));
            each.setPair('uFrom', spreadX, spreadY);
            each.setNumber('uSize', 1 - 0.03 - 0.2 * gaps);
            each.setNumber('uGleam', gleam);
            each.apply();
        }
    });
    return view;
}

/** Returns how far the floor must reach to fill a picture, whichever way it's turned, in tile edges. */
export function computeFloorRadius(width: number, height: number): number {
    return Math.hypot(width, height) / 2 / TILE_EDGE + 1;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long a tile's edge is, in the picture's pixels. */
const TILE_EDGE = 30;
/** How many tile edges a tile takes to change over, as the change passes. It's the same number in the shader. */
const EDGE_OF_CHANGE = 5;
const GLEAM_MS = 9000;
