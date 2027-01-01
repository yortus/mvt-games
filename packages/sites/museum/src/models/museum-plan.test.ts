import { describe, expect, it } from 'vitest';
import {
    BLOCKS, type Box, CURVED_CEILINGS, type CurvedCeiling, DOORWAYS, EYE_HEIGHT, findIntroducedGallery, findReadingPlace, FLOORS, GALLERIES, HEAD_HEIGHT, HUNG_ARTWORKS, type HungArtwork, isInBox, isOver, listBoxes, MAX_LIGHTS, measureToBox, OBSTACLES, PICTURE_STANDOFF, ROOM_PLANS, type RoomPlan, START, STEP_OVER_HEIGHT, TWO_SHADOWS_LAMP_ROOMS,
    VISITOR_RADIUS, WALKING_SURFACES,
} from '../data';
import { findArtworkLookedAt } from './find-artwork-looked-at';
import { findFloorLook } from './find-floor-look';
import { findRoom } from './find-room';
import { findSurfaceHeight } from './find-surface-height';

describe('the plan of the museum', () => {
    const { places, placesOffTheFloor } = findEveryPlaceInReach();

    it('introduces each gallery once, on a panel with a plate that copies the link to it', () => {
        const introduced = ROOM_PLANS.flatMap(({ wallTexts = [] }) => wallTexts.flatMap((wallText) => findIntroducedGallery(wallText) ?? []));
        expect(introduced.map(({ name }) => name).sort()).toEqual(GALLERIES.map(({ name }) => name).sort());
    });

    it('lets the visitor reach every doorway from the entrance, and never leave the floor', () => {
        const unreached = DOORWAYS.filter((doorway) => !places.some((place) => (
            Math.abs(place.floor - doorway.floor) < 0.1
            && Math.hypot(place.x - doorway.x - Math.cos(doorway.facing), place.z - doorway.z - Math.sin(doorway.facing)) < GRID
        ))).map((doorway) => `${doorway.gallery} at ${doorway.x}, ${doorway.z}`);
        expect(unreached).toEqual([]);
        expect(placesOffTheFloor).toEqual([]);
    });

    it('has a floor to hear footsteps on, everywhere the visitor can go', () => {
        expect(places.filter(({ x, z, floor }) => findFloorLook(FLOORS, x, z, floor) === undefined)).toEqual([]);
    });

    it('has one floor in every doorway, with no gap in it, and nothing else at the same height to flicker through it', () => {
        const wrong = new Set<string>();
        for (const doorway of DOORWAYS) {
            // The highest first, which is the one that shows
            const level = BLOCKS.filter((block) => Math.abs(block.maxY - doorway.floor) < 0.01).sort((a, b) => b.maxY - a.maxY);
            for (const [x, z] of listPlacesInDoorway(doorway)) {
                const [top, next] = level.filter((block) => isOver(block, x, z));
                const name = `${doorway.gallery} at ${doorway.x.toFixed(1)}, ${doorway.z.toFixed(1)}`;
                if (top === undefined || !FLOORS.some((floor) => floor === top)) wrong.add(`${name} has a gap`);
                else if (next !== undefined && next.look !== top.look && top.maxY - next.maxY < 0.0005) wrong.add(`${name} has ${top.look} and ${next.look} at one height`);
            }
        }
        expect([...wrong]).toEqual([]);
    });

    it('lets the visitor stand where they can step up to every artwork', () => {
        const unreached = HUNG_ARTWORKS.filter(({ index, area }) => !places.some(({ x, z, floor }) => {
            // Straight out from the middle of it, looking at the wall
            const across = (x - area.x) * area.rightX + (z - area.z) * area.rightZ;
            if (Math.abs(across) > GRID) return false;
            const heading = Math.atan2(-area.normalZ, -area.normalX);
            return findArtworkLookedAt(HUNG_ARTWORKS, { x, y: floor + EYE_HEIGHT, z, heading, pitch: 0 })?.index === index;
        })).map(({ artwork }) => artwork.title);
        expect(unreached).toEqual([]);
    });

    it('lets the visitor stand where they can read every sculpture\'s label', () => {
        const unreached = ROOM_PLANS.flatMap(({ sculptureLabels = [] }) => sculptureLabels).filter((label) => {
            const { x, z, floor } = findReadingPlace(label);
            return !places.some((place) => Math.abs(place.floor - floor) < 0.1 && Math.hypot(place.x - x, place.z - z) < GRID);
        }).map(({ title }) => title);
        expect(unreached).toEqual([]);
    });

    it('hangs every artwork clear of the others, and of everything that stands against its wall', () => {
        const inTheWay: string[] = [];
        const boxes = BLOCKS.filter((block) => block.look !== 'hidden').flatMap(listBoxes);
        for (const hung of HUNG_ARTWORKS) {
            const { artwork, index, area, facing } = hung;
            const near = boxes.filter((box) => Math.hypot(box.x - area.x, box.z - area.z) < box.reach + area.width);
            const points = listPointsOf(hung);
            if (near.some((box) => points.some(([x, y, z]) => isInBox(box, x, y, z)))) inTheWay.push(`a block and ${artwork.title}`);
            for (const other of HUNG_ARTWORKS) {
                if (other.index >= index || Math.hypot(area.x - other.area.x, area.y - other.area.y, area.z - other.area.z) > (area.width + other.area.width) / 2) continue;
                // Close enough to touch, which only matters on the same wall. A curved wall turns a little from one to the next
                if (Math.cos(other.facing - facing) > 0.5) inTheWay.push(`${other.artwork.title} and ${artwork.title}`);
            }
        }
        expect(inTheWay).toEqual([]);
    });

    it('shows every room that has a clear line of sight from the room the visitor is in', () => {
        const hidden = new Set<string>();
        // Small things hide too little to matter
        const isClear = createSightCheck(BLOCKS.filter(({ look }) => look !== 'glass' && look !== 'pane' && look !== 'hidden').flatMap(listBoxes).filter((box) => box.reach > 0.2));
        const placesByRoom = new Map<RoomPlan | undefined, Place[]>(ROOM_PLANS.map((plan) => [plan, []]));
        for (const place of places) placesByRoom.get(findRoom(ROOM_PLANS, place.x, place.z, place.floor))?.push(place);
        const placesIn = (plan: RoomPlan, spacing: number): Place[] => (
            placesByRoom.get(plan)?.filter(({ x, z }) => isOnGrid(x, spacing) && isOnGrid(z, spacing)) ?? []
        );
        // A visitor who sees one place from another could be seen from there too, so each pair of rooms is tried one way round
        for (let i = 0; i < ROOM_PLANS.length; i++) {
            for (let j = i + 1; j < ROOM_PLANS.length; j++) {
                const [from, to] = [ROOM_PLANS[i], ROOM_PLANS[j]];
                const unseen = [[from, to], [to, from]].filter(([eye, other]) => !eye.room.visibleRooms.includes(other.room.id));
                if (unseen.length === 0) continue;
                const targets = placesIn(to, 6 * GRID);
                if (!placesIn(from, 4 * GRID).some((eye) => targets.some((target) => isClear(eye, target)))) continue;
                for (const [eye, other] of unseen) hidden.add(`${other.room.id} from ${eye.room.id}`);
            }
        }
        expect([...hidden]).toEqual([]);
    });

    it('never has more lights in view than PixiJS 3D shades', () => {
        for (const { room } of ROOM_PLANS) {
            const plans = ROOM_PLANS.filter((plan) => room.visibleRooms.includes(plan.room.id));
            const lightCount = plans.reduce((sum, { room: { id }, lamps, artworks }) => (
                sum + lamps.length + (room.farRooms?.includes(id) ? 0 : artworks.filter((spot) => spot.hasLight !== false).length)
            ), LIGHTS_OUTSIDE + (TWO_SHADOWS_LAMP_ROOMS.includes(room.id) ? 1 : 0));
            expect(lightCount).toBeLessThanOrEqual(MAX_LIGHTS);
        }
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The sun, and the soft light from the sky. */
const LIGHTS_OUTSIDE = 2;
/** How far apart the places are that the test tries, in metres. */
const GRID = 0.25;
/** The obstacles in each square of the floor plan, and close enough to it to keep a visitor out of a place in it. */
const SQUARE = 2;
const obstaclesBySquare = new Map<string, Box[]>();

interface Place {
    readonly x: number;
    readonly z: number;
    readonly floor: number;
}

/** Finds every place that the visitor can walk to, a step at a time from the entrance, on a grid. */
function findEveryPlaceInReach(): { places: Place[]; placesOffTheFloor: Place[] } {
    const places: Place[] = [{ x: START.x, z: START.z, floor: START.floor }];
    const placesOffTheFloor: Place[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < places.length; i++) {
        const { x, z, floor } = places[i];
        for (const [stepX, stepZ] of [[GRID, 0], [-GRID, 0], [0, GRID], [0, -GRID]]) {
            const next = { x: x + stepX, z: z + stepZ, floor: findSurfaceHeight(WALKING_SURFACES, x + stepX, z + stepZ, floor) };
            const key = `${next.x.toFixed(2)} ${next.z.toFixed(2)} ${next.floor.toFixed(1)}`;
            if (seen.has(key) || isBlocked(next)) continue;
            seen.add(key);
            if (isOnFloor(next)) places.push(next);
            else placesOffTheFloor.push(next);
        }
    }
    return { places, placesOffTheFloor };
}

/** Whether a place is on a wider grid than `GRID`, so that a test can try some of the places, evenly spread. */
function isOnGrid(position: number, spacing: number): boolean {
    return Math.round(position / GRID) % Math.round(spacing / GRID) === 0;
}

function isOnFloor({ x, z }: Place): boolean {
    return WALKING_SURFACES.some((surface) => isOver(surface, x, z));
}

function isBlocked({ x, z, floor }: Place): boolean {
    return findObstaclesNear(x, z).some((box) => {
        if (box.maxY <= floor + STEP_OVER_HEIGHT || box.minY >= floor + HEAD_HEIGHT) return false;
        const dx = x - box.x;
        const dz = z - box.z;
        const beyondLength = Math.max(0, Math.abs(dx * box.cos + dz * box.sin) - box.halfLength);
        const beyondWidth = Math.max(0, Math.abs(dz * box.cos - dx * box.sin) - box.halfWidth);
        return Math.hypot(beyondLength, beyondWidth) < VISITOR_RADIUS;
    });
}

function findObstaclesNear(x: number, z: number): Box[] {
    const column = Math.floor(x / SQUARE);
    const row = Math.floor(z / SQUARE);
    const key = `${column} ${row}`;
    let near = obstaclesBySquare.get(key);
    if (near === undefined) {
        near = OBSTACLES.filter((box) => Math.hypot(box.x - (column + 0.5) * SQUARE, box.z - (row + 0.5) * SQUARE) < box.reach + SQUARE + VISITOR_RADIUS);
        obstaclesBySquare.set(key, near);
    }
    return near;
}

/** Returns places close together all over a doorway's floor, through its wall and a little way out on each side. */
function listPlacesInDoorway({ x, z, facing, width }: (typeof DOORWAYS)[number]): (readonly [x: number, z: number])[] {
    const step = 0.03;
    const places: (readonly [x: number, z: number])[] = [];
    for (let across = 0.02 - width / 2; across < width / 2; across += step) {
        // An odd number, so that no place is exactly on the line where two floors meet
        for (let out = -0.437; out < 0.45; out += step) {
            places.push([x + out * Math.cos(facing) - across * Math.sin(facing), z + out * Math.sin(facing) + across * Math.cos(facing)]);
        }
    }
    return places;
}

/** Returns points all over an artwork: on the face of its wall, on the face of its picture and just in front. */
function listPointsOf({ area }: HungArtwork): (readonly [x: number, y: number, z: number])[] {
    const shares = [-0.5, -0.375, -0.25, -0.125, 0, 0.125, 0.25, 0.375, 0.5];
    // The label is flat on the wall, and the picture stands out from it
    return [0.005 - PICTURE_STANDOFF, 0, 0.04].flatMap((out) => shares.flatMap((across) => shares.map((up) => [
        area.x + area.rightX * across * area.width + area.normalX * out,
        area.y + up * area.height,
        area.z + area.rightZ * across * area.width + area.normalZ * out,
    ] as const)));
}

/** Creates a check of whether someone at `from` can see someone at `to`, with none of `boxes` between their eyes. */
function createSightCheck(boxes: Box[]): (from: Place, to: Place) => boolean {
    // The largest hide the most, so they're tried first
    boxes.sort((a, b) => b.reach * (b.maxY - b.minY) - a.reach * (a.maxY - a.minY));
    // The boxes that hid the last few places, which most likely hide the next one too
    const recent: Box[] = [];
    // And the box that last hid each place, which most likely hides it from the next place along as well
    const lastToHide = new Map<Place, Box>();
    return (from, to) => {
        const isInTheWay = (box: Box): boolean => (
            measureToBox(box, from.x, from.floor + EYE_HEIGHT, from.z, to.x - from.x, to.floor - from.floor, to.z - from.z) < 1
        );
        const last = lastToHide.get(to);
        if (last !== undefined && isInTheWay(last)) return false;
        const again = recent.find(isInTheWay);
        if (again !== undefined) {
            lastToHide.set(to, again);
            return false;
        }
        if (CURVED_CEILINGS.some((ceiling) => goesThrough(ceiling, from, to))) return false;
        const blocker = boxes.find(isInTheWay);
        if (blocker === undefined) return true;
        lastToHide.set(to, blocker);
        recent.unshift(blocker);
        recent.length = Math.min(recent.length, 12);
        return false;
    };
}

/** Whether the line from one visitor's eyes to another's goes up or down through a curved ceiling. It does if it's under the ceiling as it reaches the height of its foot. */
function goesThrough(ceiling: CurvedCeiling, from: Place, to: Place): boolean {
    const share = (ceiling.base - from.floor - EYE_HEIGHT) / (to.floor - from.floor);
    if (!(share > 0 && share < 1)) return false;
    const x = from.x + share * (to.x - from.x);
    const z = from.z + share * (to.z - from.z);
    return ceiling.kind === 'vault'
        ? x > ceiling.x[0] && x < ceiling.x[1] && z > ceiling.z[0] && z < ceiling.z[1]
        : Math.hypot(x - ceiling.x, ((z - ceiling.z) * ceiling.radius) / (ceiling.northRadius ?? ceiling.radius)) < ceiling.radius;
}
