import type { FloorTiling } from './floor-tiling';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Where the floor lies under the frame. The frame is a circle with a radius
 * of 1, and so is the whole of the floor's own map. A point z of the frame,
 * as a complex number, shows the point (az + b) / (b*z + a*) of the map,
 * where a* is a with its second part negated. Every way to slide or turn the
 * floor without stretching it has this form.
 */
export interface FloorPlacement {
    readonly aX: number;
    readonly aY: number;
    readonly bX: number;
    readonly bY: number;
    /** Slides the floor, so that what's at one point of the frame moves to another. */
    readonly slide: (fromX: number, fromY: number, toX: number, toY: number) => void;
    /**
     * Swaps the placement for one that shows exactly the same picture of
     * `tiling`, with the tile at the middle of the frame close to the middle
     * of the map. Without this, a floor that slides for long enough would run
     * out of digits, since the map is so crowded at its rim.
     */
    readonly bringMiddleBack: (tiling: FloorTiling) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Places the floor with the middle of its map in the middle of the frame. */
export function createFloorPlacement(): FloorPlacement {
    let aX = 1;
    let aY = 0;
    let bX = 0;
    let bY = 0;

    return {
        get aX() {
            return aX;
        },
        get aY() {
            return aY;
        },
        get bX() {
            return bX;
        },
        get bY() {
            return bY;
        },

        slide(fromX, fromY, toX, toY) {
            // Two slides, through the middle: first `to` goes to the middle, and then the middle to `from`
            slideFromMiddle(fromX, fromY);
            slideFromMiddle(-toX, -toY);
        },

        bringMiddleBack(tiling) {
            const { mirrorX, mirrorRadius } = tiling;
            const wedge = (2 * Math.PI) / tiling.sides;
            let flips = 0;
            let edgeFlips = 0;
            for (let i = 0; i < MOST_FLIPS; i++) {
                // The point of the map in the middle of the frame, b / a*
                const size = aX * aX + aY * aY;
                const x = (bX * aX - bY * aY) / size;
                const y = (bX * aY + bY * aX) / size;
                const angle = Math.atan2(y, x);
                const turns = Math.round(angle / wedge);
                if (turns !== 0) {
                    turnMap(-turns * wedge);
                    // Each turn is two flips, so it changes nothing that the picture shows
                    continue;
                }
                if ((x - mirrorX) ** 2 + y * y >= mirrorRadius * mirrorRadius - 1e-9) break;
                flipOverEdge(mirrorX, mirrorRadius);
                flips++;
                edgeFlips++;
            }
            // The two colours of tile, and the two halves of each, look the same again only after an even number of each kind of flip
            if (edgeFlips % 2 === 1) {
                flipOverEdge(mirrorX, mirrorRadius);
                flips++;
            }
            if (flips % 2 === 1) flipOverMiddle();
        },
    };

    /** Puts a slide that takes the middle of the frame to (`x`, `y`) before the placement. */
    function slideFromMiddle(x: number, y: number): void {
        const scale = 1 / Math.sqrt(1 - x * x - y * y);
        const nextAX = (aX + bX * x + bY * y) * scale;
        const nextAY = (aY + bY * x - bX * y) * scale;
        const nextBX = (aX * x - aY * y + bX) * scale;
        const nextBY = (aX * y + aY * x + bY) * scale;
        // Rounding would slowly pull it out of shape
        const shape = 1 / Math.sqrt(nextAX * nextAX + nextAY * nextAY - nextBX * nextBX - nextBY * nextBY);
        aX = nextAX * shape;
        aY = nextAY * shape;
        bX = nextBX * shape;
        bY = nextBY * shape;
    }

    // In the middle of a run of flips, the placement is one that works on z*, z in a mirror. An even number of flips makes it whole again

    /** Flips the map over a tile's edge, which is part of a circle round (`mirrorX`, 0). */
    function flipOverEdge(mirrorX: number, mirrorRadius: number): void {
        const nextAX = (mirrorX * aY + bY) / mirrorRadius;
        const nextAY = (mirrorX * aX - bX) / mirrorRadius;
        const nextBX = (mirrorX * bY + aY) / mirrorRadius;
        const nextBY = (mirrorX * bX - aX) / mirrorRadius;
        aX = nextAX;
        aY = nextAY;
        bX = nextBX;
        bY = nextBY;
    }

    /** Flips the map over the line through its middle, along x. */
    function flipOverMiddle(): void {
        aY = -aY;
        bY = -bY;
    }

    /** Turns the map about its middle. */
    function turnMap(angle: number): void {
        const cos = Math.cos(angle / 2);
        const sin = Math.sin(angle / 2);
        const nextAX = aX * cos - aY * sin;
        const nextBX = bX * cos - bY * sin;
        aY = aX * sin + aY * cos;
        bY = bX * sin + bY * cos;
        aX = nextAX;
        bX = nextBX;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Far more than it takes, since the floor is brought back each time it moves. */
const MOST_FLIPS = 100;
