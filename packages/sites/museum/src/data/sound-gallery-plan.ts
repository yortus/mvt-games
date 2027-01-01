import { ENDLESS_STAIRS, FALLING_BALLS, OVAL_ROOM, PLATE, PLUCKED_STRING, TWO_LOOPS } from '../artworks';
import { createBlock } from './block';
import { EAST, LOWER_FLOOR, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayInWall, createDoorwayOpening, type Doorway } from './doorway';
import { type FloorPoint, type Frame } from './frame';
import { createBench, createFloor, createSlab } from './furniture';
import type { GalleryPlan, RoomId } from './room-plan';
import { SOUND_PASSAGE_END } from './sound-corridor-plan';
import { createWall } from './wall';
import { hangInCurve, writeInCurve } from './wall-spot';

// The Sound gallery is below the ground, to the east of the Lower Hall. It's
// an oval under an oval dome, 14.4 m by 10 m, and the visitor comes in at the
// middle of a long side. The picture at its west end is a plan of the room, and
// shows what the shape does to sound.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['sound-gallery'];
/** The passage shows its walls too, from the other side. */
const WALL_ROOMS: readonly RoomId[] = ['sound-gallery', 'sound-corridor'];
const FLOOR = LOWER_FLOOR;
/** Half its length, from east to west, and half its width. */
const HALF_LENGTH = 7.2;
const HALF_WIDTH = 5;
const MIDDLE: FloorPoint = { x: SOUND_PASSAGE_END.x, z: SOUND_PASSAGE_END.z + WALL_THICKNESS - 0.08 + HALF_WIDTH };
const WALL_TOP = FLOOR + 3.05;
const DOME_RISE = 1.35;

// Its wall is four arcs, which come within a centimetre or two of a true oval.
// An arc of a small circle goes round each end, and an arc of a large one along
// each side. They meet where the two circles share a line out from their
// middles, so there's no corner
const END_RADIUS = 3.9;
const SIDE_RADIUS = ((HALF_LENGTH - END_RADIUS) ** 2 + HALF_WIDTH ** 2 - END_RADIUS ** 2) / (2 * (HALF_WIDTH - END_RADIUS));
/** How far the middle of an end's circle is from the middle of the room, and the middle of a side's. */
const END_OUT = HALF_LENGTH - END_RADIUS;
const SIDE_OUT = SIDE_RADIUS - HALF_WIDTH;
/** Half of how far round an end goes, and a side. */
const END_ANGLE = Math.atan2(SIDE_OUT, END_OUT);
const SIDE_ANGLE = Math.PI / 2 - END_ANGLE;
const END_LENGTH = 2 * END_ANGLE * END_RADIUS;
const SIDE_LENGTH = 2 * SIDE_ANGLE * SIDE_RADIUS;
// Each one runs clockwise, as seen from above
const NORTH_SIDE: Frame = { x: MIDDLE.x, z: MIDDLE.z + SIDE_OUT, turn: 1.5 * Math.PI - SIDE_ANGLE, radius: SIDE_RADIUS };
const EAST_END: Frame = { x: MIDDLE.x + END_OUT, z: MIDDLE.z, turn: EAST - END_ANGLE, radius: END_RADIUS };
const SOUTH_SIDE: Frame = { x: MIDDLE.x, z: MIDDLE.z - SIDE_OUT, turn: SOUTH - SIDE_ANGLE, radius: SIDE_RADIUS };
const WEST_END: Frame = { x: MIDDLE.x - END_OUT, z: MIDDLE.z, turn: WEST - END_ANGLE, radius: END_RADIUS };
const ARCS = [{ frame: NORTH_SIDE, length: SIDE_LENGTH }, { frame: EAST_END, length: END_LENGTH }, { frame: SOUTH_SIDE, length: SIDE_LENGTH }, { frame: WEST_END, length: END_LENGTH }];

const DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Sound', rooms: ROOMS, frame: NORTH_SIDE, along: SIDE_LENGTH / 2, floor: FLOOR, width: 1.8, height: 2.4, hasNameOver: false });
/** The same doorway from the passage. */
const WAY_IN: Doorway = createDoorwayInWall({
    gallery: 'Sound', rooms: ['sound-corridor'], frame: NORTH_SIDE, along: SIDE_LENGTH / 2, floor: FLOOR, width: 1.8, height: 2.4, hasNameOver: false, isOnLowSide: true,
});

const WALL_LOOK = 'terracotta';
/** The rooms whose exhibits are there to be heard. */
export const SOUND_ROOMS: readonly RoomId[] = ['sound-corridor', 'sound-gallery'];

const PLACE = { rooms: ROOMS, look: WALL_LOOK, floor: FLOOR, ceiling: FLOOR + 3.4 } as const;
/** How far the outer pictures on each side are from its ends. */
const FROM_END = 2.1;
const hung = [
    hangInCurve({ spots: [{ artwork: PLATE, fromLeft: SIDE_LENGTH - FROM_END }], frame: NORTH_SIDE, ...PLACE }),
    hangInCurve({
        spots: [{ artwork: PLUCKED_STRING, fromLeft: FROM_END }, { artwork: FALLING_BALLS, fromLeft: SIDE_LENGTH / 2 }, { artwork: TWO_LOOPS, fromLeft: SIDE_LENGTH - FROM_END }],
        frame: SOUTH_SIDE, ...PLACE,
    }),
    hangInCurve({ spots: [{ artwork: OVAL_ROOM, fromLeft: END_LENGTH / 2 }], frame: WEST_END, ...PLACE }),
    hangInCurve({ spots: [{ artwork: ENDLESS_STAIRS, fromLeft: FROM_END }], frame: NORTH_SIDE, ...PLACE }),
];
const words = [
    writeInCurve({
        frame: EAST_END, along: END_LENGTH / 2, rooms: ROOMS, look: WALL_LOOK, floor: FLOOR, width: 1.35,
        title: 'Curved Rooms',
        text: 'This room has the same shape as the one in the picture at the far end. Several older buildings are known for what their curves do to sound. In the dome of St Paul\'s Cathedral in London, a whisper against the round wall can be heard from the far side. National Statuary Hall, in the United States Capitol, is known for its echoes too, and guides there like to be heard from across the room. Neither was built for the purpose. The architects wanted a dome, and the acoustics came with it.',
    }),
];

export const SOUND_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'sound-gallery', visibleRooms: ['sound-gallery', 'sound-corridor'] },
    blocks: [
        ...ARCS.flatMap(({ frame, length }) => createWall({
            rooms: WALL_ROOMS, frame, axis: 'x', along: [0, length], lowSide: -WALL_THICKNESS, y: [FLOOR - 0.3, WALL_TOP + 0.05], look: WALL_LOOK,
            openings: frame === NORTH_SIDE ? [createDoorwayOpening(DOORWAY)] : [], skirtings: [{ side: 'high', floor: FLOOR }],
        })),
        // A line of light where the dome starts
        ...ARCS.map(({ frame, length }) => createBlock({ look: 'glow', rooms: ROOMS, frame, x: [0, length], y: [WALL_TOP - 0.05, WALL_TOP - 0.02], z: [0, 0.07], isPassable: true })),
        // It runs on under the walls, where nothing sees that it's square
        createSlab('oak', ROOMS, [MIDDLE.x - HALF_LENGTH - 0.1, MIDDLE.x + HALF_LENGTH + 0.1], [MIDDLE.z - HALF_WIDTH - WALL_THICKNESS - 0.02, MIDDLE.z + HALF_WIDTH + 0.1], FLOOR),
        ...[DOORWAY, WAY_IN].flatMap(createDoorwayBlocks),
        ...[-1.35, 1.35].flatMap((across) => createBench(ROOMS, { x: MIDDLE.x + across, z: MIDDLE.z + 0.2, floor: FLOOR }, 'x')),
        ...hung.flatMap(({ panels }) => panels),
        ...words.map(({ panel }) => panel),
    ],
    walkingSurfaces: [
        // Through the doorway, and then the room's own shape, which the map shows
        createFloor([MIDDLE.x - 0.9, MIDDLE.x + 0.9], [MIDDLE.z - HALF_WIDTH - WALL_THICKNESS - 0.05, MIDDLE.z - HALF_WIDTH + 0.2], FLOOR),
        ...ARCS.map(({ frame, length }) => createFloor([0, length], [0, frame === EAST_END || frame === WEST_END ? END_RADIUS : HALF_WIDTH], FLOOR, frame)),
        createFloor([MIDDLE.x - END_OUT, MIDDLE.x + END_OUT], [MIDDLE.z - 1, MIDDLE.z + 1], FLOOR),
    ],
    doorways: [WAY_IN],
    lamps: [-4.2, 0, 4.2].map((across) => ({ x: MIDDLE.x + across, y: FLOOR + 3, z: MIDDLE.z, intensity: 9, range: 8 })),
    ceilingPanels: [],
    plants: [],
    artworks: hung.flatMap(({ artworks }) => artworks),
    wallTexts: words.map(({ wallText }) => wallText),
    curvedCeilings: [{ kind: 'dome', look: 'plaster', rooms: ROOMS, ...MIDDLE, radius: HALF_LENGTH + 0.12, northRadius: HALF_WIDTH + 0.12, holeRadius: 0, base: WALL_TOP, rise: DOME_RISE }],
    arrival: { x: MIDDLE.x, z: MIDDLE.z - HALF_WIDTH + 1.1, floor: FLOOR, heading: SOUTH },
    middle: MIDDLE,
};
