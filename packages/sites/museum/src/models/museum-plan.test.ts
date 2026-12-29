import { describe, expect, it } from 'vitest';
import {
    type Block, BLOCKS, DOORWAYS, EYE_HEIGHT, FLOORS, HEAD_HEIGHT, HUNG_ARTWORKS, MAX_LIGHTS, ROOM_PLANS, type Room, ROOMS, START, STEP_OVER_HEIGHT, VISITOR_RADIUS, WALKING_SURFACES,
} from '../data';
import { findArtworkLookedAt } from './find-artwork-looked-at';
import { findFloorLook } from './find-floor-look';
import { findSurfaceHeight } from './find-surface-height';

describe('the plan of the museum', () => {
    const { places, placesOffTheFloor } = findEveryPlaceInReach();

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

    it('hangs every artwork clear of the others, and of everything that stands against its wall', () => {
        const inTheWay: string[] = [];
        for (const { artwork, index, area, facing } of HUNG_ARTWORKS) {
            const reachX = (Math.abs(area.rightX) * area.width) / 2 + Math.abs(area.normalX) * 0.04;
            const reachZ = (Math.abs(area.rightZ) * area.width) / 2 + Math.abs(area.normalZ) * 0.04;
            const overlaps = (block: Pick<Block, 'minX' | 'maxX' | 'minY' | 'maxY' | 'minZ' | 'maxZ'>): boolean => (
                block.minX < area.x + reachX && block.maxX > area.x - reachX && block.minZ < area.z + reachZ && block.maxZ > area.z - reachZ
                && block.minY < area.y + area.height / 2 && block.maxY > area.y - area.height / 2
            );
            if (BLOCKS.some(overlaps)) inTheWay.push(`a block and ${artwork.title}`);
            for (const other of HUNG_ARTWORKS) {
                if (other.index >= index || Math.hypot(area.x - other.area.x, area.y - other.area.y, area.z - other.area.z) > (area.width + other.area.width) / 2) continue;
                // Close enough to touch, which only matters on the same wall
                if (other.facing === facing) inTheWay.push(`${other.artwork.title} and ${artwork.title}`);
            }
        }
        expect(inTheWay).toEqual([]);
    });

    it('shows every room that has a clear line of sight from the room the visitor is in', () => {
        const hidden = new Set<string>();
        const isClear = createSightCheck(BLOCKS.filter((block) => block.look !== 'glass' && block.look !== 'hidden'));
        // A visitor who sees one place from another could be seen from there too, so each pair of rooms is tried one way round
        // Two rooms' boxes can overlap, and a place is in the first of them, as it is for the visitor
        const holds = (room: Room, { x, z, floor }: Place): boolean => (
            floor >= room.minY && floor <= room.maxY && x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ
        );
        const roomOfPlace = new Map(places.map((place) => [place, ROOMS.find((room) => holds(room, place))]));
        const placesIn = (room: Room, spacing: number): Place[] => (
            places.filter((place) => roomOfPlace.get(place) === room && isOnGrid(place.x, spacing) && isOnGrid(place.z, spacing))
        );
        for (let i = 0; i < ROOMS.length; i++) {
            for (let j = i + 1; j < ROOMS.length; j++) {
                const [from, to] = [ROOMS[i], ROOMS[j]];
                const unseen = [[from, to], [to, from]].filter(([eye, other]) => !eye.visibleRooms.includes(other.id));
                if (unseen.length === 0) continue;
                const targets = placesIn(to, 3 * GRID);
                if (!placesIn(from, 2 * GRID).some((eye) => targets.some((target) => isClear(eye, target)))) continue;
                for (const [eye, other] of unseen) hidden.add(`${other.id} from ${eye.id}`);
            }
        }
        expect([...hidden]).toEqual([]);
    });

    it('never has more lights in view than PixiJS 3D shades', () => {
        for (const room of ROOMS) {
            const plans = ROOM_PLANS.filter((plan) => room.visibleRooms.includes(plan.room.id));
            // Each artwork has a light of its own
            const lightCount = plans.reduce((sum, plan) => sum + plan.lamps.length + plan.artworks.length, LIGHTS_OUTSIDE);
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
const OBSTACLES = BLOCKS.filter((block) => block.isPassable !== true);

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
    return WALKING_SURFACES.some((surface) => x >= surface.minX && x <= surface.maxX && z >= surface.minZ && z <= surface.maxZ);
}

function isBlocked({ x, z, floor }: Place): boolean {
    return OBSTACLES.some((block) => (
        block.maxY > floor + STEP_OVER_HEIGHT && block.minY < floor + HEAD_HEIGHT
        && x > block.minX - VISITOR_RADIUS && x < block.maxX + VISITOR_RADIUS && z > block.minZ - VISITOR_RADIUS && z < block.maxZ + VISITOR_RADIUS
    ));
}

/** Creates a check of whether someone at `from` can see someone at `to`, with none of `blocks` between their eyes. */
function createSightCheck(blocks: readonly Block[]): (from: Place, to: Place) => boolean {
    const boxes = blocks.map(({ minX, minY, minZ, maxX, maxY, maxZ }) => ({ low: [minX, minY, minZ], high: [maxX, maxY, maxZ] }));
    const start = [0, 0, 0];
    const reach = [0, 0, 0];
    return (from, to) => {
        start[0] = from.x;
        start[1] = from.floor + EYE_HEIGHT;
        start[2] = from.z;
        reach[0] = to.x - from.x;
        reach[1] = to.floor - from.floor;
        reach[2] = to.z - from.z;
        const blocker = boxes.findIndex(isInTheWay);
        // What blocks one line of sight most likely blocks the next, so it's tried first
        if (blocker > 0) [boxes[0], boxes[blocker]] = [boxes[blocker], boxes[0]];
        return blocker === -1;
    };

    function isInTheWay({ low, high }: { low: number[]; high: number[] }): boolean {
        let enter = 0;
        let leave = 1;
        for (let axis = 0; axis < 3; axis++) {
            if (Math.abs(reach[axis]) < 1e-9) {
                if (start[axis] < low[axis] || start[axis] > high[axis]) return false;
                continue;
            }
            const a = (low[axis] - start[axis]) / reach[axis];
            const b = (high[axis] - start[axis]) / reach[axis];
            enter = Math.max(enter, Math.min(a, b));
            leave = Math.min(leave, Math.max(a, b));
            if (enter >= leave) return false;
        }
        return true;
    }
}
