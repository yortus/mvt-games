import { expect, it } from 'vitest';
import { createFloorPlacement, type FloorPlacement } from './floor-placement';
import { FLOOR_TILINGS, type FloorTiling } from './floor-tiling';

it.each(FLOOR_TILINGS)('shows the same picture after it brings the middle back, with $sides sides', (tiling) => {
    const placement = createFloorPlacement();
    // Far enough to cross several tiles, and not so far that the comparison itself runs out of digits
    for (const [x, y] of [[0.5, 0.1], [0.3, -0.5], [0.4, 0.35]]) placement.slide(0, 0, x, y);
    const before = POINTS.map(([x, y]) => findPlaceInTile(placement, tiling, x, y));
    const farOut = findMiddle(placement);
    placement.bringMiddleBack(tiling);
    const after = POINTS.map(([x, y]) => findPlaceInTile(placement, tiling, x, y));

    expect(farOut).toBeGreaterThan(0.7);
    expect(findMiddle(placement)).toBeLessThan(0.7);
    for (let i = 0; i < POINTS.length; i++) {
        for (let j = 0; j < before[i].length; j++) expect(after[i][j]).toBeCloseTo(before[i][j], 6);
    }
});

it('keeps what is held under the pointer', () => {
    const placement = createFloorPlacement();
    placement.slide(0, 0, 0.2, 0.3);
    const held = findOnMap(placement, -0.4, 0.1);
    placement.slide(-0.4, 0.1, 0.5, 0.6);
    const moved = findOnMap(placement, 0.5, 0.6);
    expect(moved[0]).toBeCloseTo(held[0], 9);
    expect(moved[1]).toBeCloseTo(held[1], 9);
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const POINTS = [[0, 0], [0.31, 0.12], [-0.2, 0.44], [-0.5, -0.33], [0.12, -0.61]] as const;

/** Returns the point of the map that a point of the frame shows. */
function findOnMap({ aX, aY, bX, bY }: FloorPlacement, x: number, y: number): [x: number, y: number] {
    const topX = aX * x - aY * y + bX;
    const topY = aX * y + aY * x + bY;
    const bottomX = bX * x + bY * y + aX;
    const bottomY = bX * y - bY * x - aY;
    const size = bottomX ** 2 + bottomY ** 2;
    return [(topX * bottomX + topY * bottomY) / size, (topY * bottomX - topX * bottomY) / size];
}

/** Returns how far from the middle of the map the middle of the frame is. */
function findMiddle(placement: FloorPlacement): number {
    return Math.hypot(...findOnMap(placement, 0, 0));
}

/** Folds a point into one half of one corner of the middle tile, as the view does. Returns where it lands, whether that's a mirror image, and which colour of tile it's in. */
function findPlaceInTile(placement: FloorPlacement, { sides, tilesAtCorner, mirrorX, mirrorRadius }: FloorTiling, frameX: number, frameY: number): number[] {
    let [x, y] = findOnMap(placement, frameX, frameY);
    let flips = 0;
    let edgeFlips = 0;
    for (let i = 0; i < 200; i++) {
        const wedge = (2 * Math.PI) / sides;
        const angle = Math.atan2(y, x) - Math.round(Math.atan2(y, x) / wedge) * wedge;
        const radius = Math.hypot(x, y);
        x = radius * Math.cos(angle);
        y = radius * Math.sin(angle);
        const size = (x - mirrorX) ** 2 + y * y;
        if (size >= mirrorRadius ** 2) break;
        x = mirrorX + ((x - mirrorX) * mirrorRadius ** 2) / size;
        y = (y * mirrorRadius ** 2) / size;
        flips++;
        edgeFlips++;
    }
    if (y < 0) flips++;
    // With three tiles at each corner, two colours can't take turns, so they're all alike
    return [x, Math.abs(y), flips % 2, tilesAtCorner === 4 ? edgeFlips % 2 : 0];
}
