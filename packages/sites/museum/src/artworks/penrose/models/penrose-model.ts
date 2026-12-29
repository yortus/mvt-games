import type { Random } from '@mvtjs/game-kit/random';
import { createMultigridTiles, type MultigridTiles, type TileSet } from '@mvtjs/demos/entries/penrose-tiling/models';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many points the stars in each tiling have. 5 is Penrose's own. */
export const SYMMETRIES: readonly number[] = [5, 7, 8, 9, 12];

/** The tiles in one round part of a pattern that goes on for ever. */
export interface PatternPart {
    readonly tiles: TileSet;
    /** Where the middle of this part is in the whole pattern, which the tiles are measured from the middle of. */
    readonly middleX: number;
    readonly middleY: number;
}

/**
 * A round floor of tiles that never repeat. Now and then it changes to
 * another tiling. The change spreads outward from one place, and each tile
 * gives way to the new ones as it's reached. Lengths are in tile edges, from
 * the middle of the floor, and the floor slowly turns.
 */
export interface PenroseModel {
    /** The tiling, one of `SYMMETRIES`. Setting it starts a change from the middle. */
    symmetry: number;
    /** How wide the gaps between the tiles are, from 0 to 1. */
    gaps: number;
    readonly part: PatternPart;
    /** What `part` is taking the place of. It's empty until the first change. */
    readonly oldPart: PatternPart;
    /** Changes whenever the tiles do. */
    readonly version: number;
    /** How far the change has spread, from 0 to 1, when the old tiles have all gone. */
    readonly spread: number;
    /** Where it spreads from. */
    readonly spreadX: number;
    readonly spreadY: number;
    /** How far the floor has turned, in radians. */
    readonly turn: number;
    /** Changes to the next tiling, from the place that was touched. */
    readonly touch: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PenroseModelOptions {
    readonly random: Random;
    /** How far the floor reaches from its middle, in tile edges. */
    readonly radius: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createPenroseModel({ random, radius }: PenroseModelOptions): PenroseModel {
    let part = createPart();
    let oldPart = createPart();
    let symmetry = SYMMETRIES[0];
    /** The tiling to change to next, once any change that's under way has finished. */
    let wanted = symmetry;
    let spread = 1;
    let spreadX = 0;
    let spreadY = 0;
    let turn = 0;
    let version = 0;
    let restMs = REST_MS;
    layTiles();

    return {
        gaps: 0.3,
        get symmetry() {
            return wanted;
        },
        set symmetry(value) {
            if (!SYMMETRIES.includes(value)) return;
            wanted = value;
            spreadFromMiddle();
        },
        get part() {
            return part;
        },
        get oldPart() {
            return oldPart;
        },
        get version() {
            return version;
        },
        get spread() {
            return spread;
        },
        get spreadX() {
            return spreadX;
        },
        get spreadY() {
            return spreadY;
        },
        get turn() {
            return turn;
        },

        touch(x, y) {
            // A change that's under way finishes first
            if (spread < 1) return;
            wanted = chooseNext();
            spreadX = x;
            spreadY = y;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
            if (spread < 1) {
                spread = Math.min(1, spread + deltaMs / SPREAD_MS);
                return;
            }
            if (wanted === symmetry) {
                restMs -= deltaMs;
                if (restMs > 0) return;
                wanted = chooseNext();
                spreadFromMiddle();
            }
            symmetry = wanted;
            const freed = oldPart;
            oldPart = part;
            part = freed;
            spread = 0;
            restMs = REST_MS;
            layTiles();
        },
    };

    function chooseNext(): number {
        return SYMMETRIES[(SYMMETRIES.indexOf(symmetry) + 1) % SYMMETRIES.length];
    }

    function spreadFromMiddle(): void {
        if (spread < 1) return;
        spreadX = 0;
        spreadY = 0;
    }

    function layTiles(): void {
        version++;
        part.middleX = random.between(-FARTHEST, FARTHEST);
        part.middleY = random.between(-FARTHEST, FARTHEST);
        part.tiles.lay(symmetry, random.next(), part.middleX, part.middleY, radius);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const REST_MS = 16_000;
const SPREAD_MS = 4200;
const TURN_MS = 400_000;
/** How far from the middle of its pattern the part shown can be, in tile edges. */
const FARTHEST = 200;

function createPart(): { tiles: MultigridTiles; middleX: number; middleY: number } {
    return { tiles: createMultigridTiles(), middleX: 0, middleY: 0 };
}
