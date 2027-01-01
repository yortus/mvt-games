// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Two tiles of a floor that are the same grey, though they don't look it. The
 * visitor can lift one, and lay it beside the other. After a while it goes
 * back to its place.
 */
export interface SameGreyModel {
    /** Whether a bar of the same grey joins the two tiles. */
    isJoined: boolean;
    /** How far each tile is from its place, as x and y one after another, in heights of the picture. */
    readonly offsets: Float32Array;
    /** The tile that's held, if one is. */
    readonly heldTile: number | undefined;
    readonly lift: (tile: number) => void;
    /** Moves the tile that's held. */
    readonly moveBy: (x: number, y: number) => void;
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSameGreyModel(): SameGreyModel {
    const offsets = new Float32Array(TILE_COUNT * 2);
    /** How much longer each tile stays where the visitor left it. */
    const restMs = new Float32Array(TILE_COUNT);
    let heldTile: number | undefined;

    const model: SameGreyModel = {
        isJoined: false,
        offsets,
        get heldTile() {
            return heldTile;
        },

        lift(tile) {
            heldTile = tile;
        },

        moveBy(x, y) {
            if (heldTile === undefined) return;
            offsets[heldTile * 2] += x;
            offsets[heldTile * 2 + 1] += y;
            restMs[heldTile] = REST_MS;
        },

        release() {
            heldTile = undefined;
        },

        update(deltaMs) {
            for (let tile = 0; tile < TILE_COUNT; tile++) {
                if (tile === heldTile) continue;
                const restedMs = Math.min(restMs[tile], deltaMs);
                restMs[tile] -= restedMs;
                const share = Math.exp(-(deltaMs - restedMs) / RETURN_MS);
                offsets[tile * 2] *= share;
                offsets[tile * 2 + 1] *= share;
            }
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const TILE_COUNT = 2;
const REST_MS = 9000;
const RETURN_MS = 500;
