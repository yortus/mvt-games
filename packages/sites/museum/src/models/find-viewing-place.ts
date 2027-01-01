import type { VisitorPlace } from '../artworks';
import { EYE_HEIGHT, FIELD_OF_VIEW, HEAD_HEIGHT, type HungArtwork, measureToBox, OBSTACLES, REACH, ROOM_PLANS, STEP_OVER_HEIGHT, VISITOR_RADIUS } from '../data';
import { findRoom } from './find-room';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns where a visitor stands to look at an artwork, facing it: where they
 * can see all of it, with its label, and close enough to use it if it isn't
 * too large for that. If something is in the way there, such as a bench, they
 * stand closer or to one side. Where nowhere has a view of it all, as in a
 * narrow corridor, they stand where they see the most. Returns undefined if
 * there's no room anywhere in front of it.
 */
export function findViewingPlace(hung: HungArtwork): VisitorPlace | undefined {
    const { area, floor } = hung;
    let best: VisitorPlace | undefined;
    let smallestSpread = Infinity;
    const furthest = findUsualDistance(hung);
    for (const aside of ASIDES) {
        for (let distance = furthest; distance >= CLOSEST; distance -= CLOSER_STEP) {
            const x = area.x + area.normalX * distance + area.rightX * aside;
            const z = area.z + area.normalZ * distance + area.rightZ * aside;
            const place = { x, z, floor, heading: Math.atan2(area.z - z, area.x - x) };
            const spread = measureSpread(place, hung);
            if (spread >= smallestSpread || !isRoomToStand(place) || isHidden(place, hung)) continue;
            best = place;
            smallestSpread = spread;
            if (spread <= (aside === 0 ? MOST_SPREAD_IN_FRONT : 1)) return place;
        }
    }
    return best;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The places to try to each side, in metres, straight in front first. */
const ASIDES = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2];
/** How close to an artwork they can be stood, and how much closer each try is. */
const CLOSEST = 0.9;
const CLOSER_STEP = 0.1;
/** How far they stand from most artworks: near enough to use one, and far enough that the help along the bottom of the view isn't over its controls. */
const USUAL_DISTANCE = REACH - 0.4;
/** An artwork that needs only a little more than the visitor's reach is used from within it, though its ends may be out of view. */
const JUST_IN_REACH = REACH - 0.05;
const SMALLEST_LOSS = 1.15;
/** How far past the view an artwork can spread before it's better seen from one side, where 1 just fits. */
const MOST_SPREAD_IN_FRONT = 1.2;
/** How far an artwork can reach from the middle of the view toward its top and its sides, in a window that isn't a wide one, for each metre that it's away. */
const VIEW_UP = 0.92 * Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
const VIEW_ACROSS = 1.5 * VIEW_UP;

function findUsualDistance({ area, floor }: HungArtwork): number {
    const up = Math.abs(area.y - floor - EYE_HEIGHT) + area.height / 2;
    const distance = Math.max(USUAL_DISTANCE, up / VIEW_UP, area.width / 2 / VIEW_ACROSS);
    return distance > JUST_IN_REACH && distance < JUST_IN_REACH * SMALLEST_LOSS ? JUST_IN_REACH : distance;
}

/** Returns how far across the view an artwork spreads from the middle, where 1 just fits. It goes by the corner that's furthest out. */
function measureSpread({ x, z, floor, heading }: VisitorPlace, { area }: HungArtwork): number {
    const lookX = Math.cos(heading);
    const lookZ = Math.sin(heading);
    const up = Math.abs(area.y - floor - EYE_HEIGHT) + area.height / 2;
    let spread = 0;
    for (const side of [-0.5, 0.5]) {
        const dx = area.x + area.rightX * area.width * side - x;
        const dz = area.z + area.rightZ * area.width * side - z;
        const ahead = dx * lookX + dz * lookZ;
        if (ahead <= 0) return Infinity;
        spread = Math.max(spread, Math.abs(dz * lookX - dx * lookZ) / ahead / VIEW_ACROSS, up / ahead / VIEW_UP);
    }
    // A corner that only just fits still fits, whatever the rounding
    return spread - 0.001;
}

/** Whether there's a floor at a place, and nothing that the visitor would touch. */
function isRoomToStand({ x, z, floor }: VisitorPlace): boolean {
    if (findRoom(ROOM_PLANS, x, z, floor) === undefined) return false;
    return !OBSTACLES.some((box) => {
        if (box.maxY <= floor + STEP_OVER_HEIGHT || box.minY >= floor + HEAD_HEIGHT) return false;
        const dx = x - box.x;
        const dz = z - box.z;
        const beyondLength = Math.max(0, Math.abs(dx * box.cos + dz * box.sin) - box.halfLength);
        const beyondWidth = Math.max(0, Math.abs(dz * box.cos - dx * box.sin) - box.halfWidth);
        return Math.hypot(beyondLength, beyondWidth) < VISITOR_RADIUS;
    });
}

/** Whether part of the building is between the visitor's eyes and the middle of an artwork, or any of its corners. */
function isHidden({ x, z, floor }: VisitorPlace, { area }: HungArtwork): boolean {
    const y = floor + EYE_HEIGHT;
    return LOOKS.some(([side, height]) => {
        const toX = area.x + area.rightX * area.width * side - x;
        const toY = area.y + area.height * height - y;
        const toZ = area.z + area.rightZ * area.width * side - z;
        return OBSTACLES.some((box) => measureToBox(box, x, y, z, toX, toY, toZ) < NEARLY_THERE);
    });
}

/** The middle of an artwork and its corners, as shares of its width and its height. */
const LOOKS = [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const;
/** How much of the way to an artwork has to be clear. It leaves out the wall that it hangs on, which may be a round one. */
const NEARLY_THERE = 0.9;
