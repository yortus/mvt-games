import { COATS, FLOCK, FROST, JELLYFISH, LEAF, POND, RIVER, SEED_HEAD, SLIME_MOULD } from '../artworks';
import { createBlock, type Extent } from './block';
import { FIRST_FLOOR, NORTH, SOUTH, WALL_THICKNESS } from './constants';
import type { Dome } from './curved-ceiling';
import { createDoorwayBlocks, createDoorwayInWall, createDoorwayOpening, type Doorway } from './doorway';
import type { FloorPoint, Frame } from './frame';
import { createColumn, createFloor, createRoundBench, createRoundStand, createSlab } from './furniture';
import { NATURE_CORRIDOR_END } from './nature-corridor-plan';
import type { FloorSpot, GalleryPlan, RoomId } from './room-plan';
import { placeLabel } from './sculpture-label';
import { createWall } from './wall';
import { hangInCurve } from './wall-spot';

// The Nature gallery is round, under a dome with an opening at its top, and
// stands on pillars in the garden. In the middle is a round bed, where a
// large flower opens and closes.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['nature-gallery'];
const FLOOR = FIRST_FLOOR;
const RADIUS = 7;
const ROUND = 2 * Math.PI * RADIUS;
const WALL_TOP = FLOOR + 3.4;
const DOME_RISE = 3.2;
const HOLE_RADIUS = 1.5;
const MIDDLE: FloorPoint = { x: NATURE_CORRIDOR_END.x, z: NATURE_CORRIDOR_END.z - WALL_THICKNESS - RADIUS };
/** The wall, from its north point clockwise, so that the doorway, in the south, is half way along it. */
const WALL: Frame = { ...MIDDLE, turn: NORTH, radius: RADIUS };
/** The same circle from the doorway, for the artworks. */
const FROM_DOORWAY: Frame = { ...MIDDLE, turn: SOUTH, radius: RADIUS };

/** The flower, in its bed in the middle. */
export const FLOWER_SPOT: FloorSpot = { ...MIDDLE, floor: FLOOR };
const BED_RADIUS = 1.35;
/** How high its soil is above the floor. */
export const FLOWER_BED_HEIGHT = 0.42;

const DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Nature', rooms: ROOMS, frame: WALL, along: ROUND / 2, floor: FLOOR, width: 1.8, hasNameOver: false });
/** The same doorway from the corridor, where its name is. */
const WAY_IN: Doorway = createDoorwayInWall({ gallery: 'Nature', rooms: ['nature-corridor'], frame: WALL, along: ROUND / 2, floor: FLOOR, width: 1.8, isOnLowSide: true });
const y: Extent = [FLOOR - 0.35, WALL_TOP + 0.12];
const DOME: Dome = {
    kind: 'dome', look: 'plaster', rooms: ROOMS, ...MIDDLE, radius: RADIUS, holeRadius: HOLE_RADIUS, base: WALL_TOP, rise: DOME_RISE,
    // A ring of narrow windows round its foot
    openings: Array.from({ length: 16 }, (_, i) => ({ along: [(i + 0.28) / 16, (i + 0.72) / 16], up: [0.1, 0.34] })),
};
const hung = hangInCurve({
    // Clockwise from the doorway, as a visitor would go round who starts on the left: what grows, the water, and the sky
    spots: [COATS, SLIME_MOULD, FROST, SEED_HEAD, JELLYFISH, LEAF, FLOCK, POND, RIVER].map((artwork, i) => ({ artwork, fromLeft: 4.2 + i * 4.45 })),
    frame: FROM_DOORWAY, rooms: ROOMS, look: 'plaster', floor: FLOOR, ceiling: FLOOR + 3.9,
});

export const NATURE_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'nature-gallery', visibleRooms: ['nature-gallery', 'nature-corridor'] },
    blocks: [
        ...createWall({
            rooms: ['nature-gallery', 'nature-corridor'], frame: WALL, axis: 'x', along: [0, ROUND], lowSide: -WALL_THICKNESS, y,
            openings: [createDoorwayOpening(DOORWAY)], skirtings: [{ side: 'high', floor: FLOOR }],
        }),
        createSlab('oak', ROOMS, [0, ROUND], [0, RADIUS], FLOOR, WALL),
        // The doorway's sill. It's as wide as the corridor, whose floor stops short of the round wall on each side of the doorway
        createSlab('oak', ROOMS, [MIDDLE.x - 1.5, MIDDLE.x + 1.5], [MIDDLE.z + RADIUS - 0.1, NATURE_CORRIDOR_END.z + 0.02], FLOOR - 0.001),
        ...createDoorwayBlocks(DOORWAY),
        ...createDoorwayBlocks(WAY_IN),
        ...hung.panels,
        // The bed: a stone kerb round dark soil, which is a stand of its own so that visitors stay out of it, and a bench round that
        createRoundStand(ROOMS, FLOWER_SPOT, BED_RADIUS, 0.4),
        createBlock({ look: 'soil', rooms: ROOMS, frame: { ...MIDDLE, turn: 0, radius: BED_RADIUS - 0.12 }, x: [0, 2 * Math.PI * (BED_RADIUS - 0.12)], y: [FLOOR + 0.4, FLOOR + FLOWER_BED_HEIGHT], z: [0, BED_RADIUS - 0.12], isPassable: true }),
        ...createRoundBench(ROOMS, FLOWER_SPOT, BED_RADIUS + 0.62),
        // What holds it up, in the garden
        ...Array.from({ length: 8 }, (_, i) => {
            const angle = ((i + 0.5) / 8) * 2 * Math.PI;
            return createColumn(ROOMS, { x: MIDDLE.x + 5.9 * Math.cos(angle), z: MIDDLE.z + 5.9 * Math.sin(angle), floor: 0 }, FLOOR - 0.3, 0.17);
        }),
    ],
    walkingSurfaces: [
        createFloor([0, ROUND], [0, RADIUS], FLOOR, WALL),
        createFloor([MIDDLE.x - 0.9, MIDDLE.x + 0.9], [MIDDLE.z + RADIUS - 0.1, NATURE_CORRIDOR_END.z + 0.05], FLOOR),
    ],
    doorways: [WAY_IN],
    lamps: [0, 1, 2].map((i) => {
        const angle = NORTH + (i * 2 * Math.PI) / 3;
        return { x: MIDDLE.x + 3.6 * Math.cos(angle), y: FLOOR + 2, z: MIDDLE.z + 3.6 * Math.sin(angle), intensity: 7, range: 8 };
    }),
    ceilingPanels: [],
    plants: [],
    artworks: hung.artworks,
    curvedCeilings: [DOME],
    ribs: [{
        rooms: ROOMS, radius: 0.05,
        points: Array.from({ length: 33 }, (_, i) => {
            const angle = (i / 32) * 2 * Math.PI;
            return [MIDDLE.x + HOLE_RADIUS * Math.cos(angle), WALL_TOP + DOME_RISE * Math.sin(Math.acos(HOLE_RADIUS / RADIUS)) + 0.1, MIDDLE.z + HOLE_RADIUS * Math.sin(angle)] as const;
        }),
    }],
    arrival: { x: MIDDLE.x, z: MIDDLE.z + RADIUS - 1.2, floor: FLOOR, heading: NORTH },
    middle: MIDDLE,
    outsideSeenFrom: ['chaos-corridor', 'atrium'],
    sculptureLabels: [{
        title: 'Water Lily',
        text: 'A hardy water lily opens in the morning and closes by late afternoon. It repeats this for a few days, and then the stalk bends and draws the flower under water, where the seeds ripen. The day of this larger flower lasts 44 seconds. The outer petals move first and each ring inside follows a moment later.',
        ...placeLabel({ beside: FLOWER_SPOT, facing: SOUTH, reach: BED_RADIUS + 0.62 }),
    }],
};
