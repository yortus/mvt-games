import { BEAM, CREATURE, FEW_COLOURS, FIRE, MEMORY, WATERFALL } from '../artworks';
import type { Extent } from './block';
import { EAST, LOWER_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { createBench, createFloor, createSlab } from './furniture';
import { PIXELS_GALLERY_DOORWAY } from './pixels-corridor-plan';
import type { GalleryPlan, RoomId } from './room-plan';
import { createSteppedRoom } from './stepped-room';
import { hangOnWall } from './wall-spot';

// The Pixels gallery is below the ground, to the west of the Lower Hall. It's
// a round room, as round as squares can make it, and its ceiling goes up in
// steps to the middle. It's dark, and most of its light comes from the
// pictures. The rest is blue, from a thin line round each step in the ceiling.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['pixels-gallery'];
const FLOOR = LOWER_FLOOR;
const SIZE = 2.2;
/** Its sides, by the faces of its straight walls. */
const EAST_X = PIXELS_GALLERY_DOORWAY.x - WALL_THICKNESS;
const WEST_X = EAST_X - 7 * SIZE;
const NORTH_Z = PIXELS_GALLERY_DOORWAY.z - 3.5 * SIZE;
const SOUTH_Z = NORTH_Z + 7 * SIZE;
const MIDDLE = { x: (WEST_X + EAST_X) / 2, z: PIXELS_GALLERY_DOORWAY.z } as const;
const CEILINGS = [FLOOR + 3.2, FLOOR + 3.75, FLOOR + 4.3];
const DOORWAY = { ...PIXELS_GALLERY_DOORWAY, rooms: ROOMS, x: EAST_X, facing: WEST };
const DOORWAY_ALONG: Extent = createDoorwayOpening(PIXELS_GALLERY_DOORWAY).along;

const shell = createSteppedRoom({
    squares: [
        '..111..',
        '.12221.',
        '1233321',
        '1233321',
        '1233321',
        '.12221.',
        '..111..',
    ],
    x: WEST_X, z: NORTH_Z, size: SIZE, floor: FLOOR, ceilings: CEILINGS, top: FLOOR + 4.5,
    // The corridor and its alcove are on the other side of some of the walls
    rooms: ROOMS, wallRooms: ['pixels-gallery', 'pixels-corridor'],
    floorLook: 'slate', wallLook: 'petrol', ceilingLook: 'dark', stepLook: 'neon',
    openings: [{ ...createDoorwayOpening(PIXELS_GALLERY_DOORWAY), x: EAST_X }],
});
/** Two pictures on each long wall, by how far the middle of each is from the wall's left end. The straight part is the middle three of its seven squares. */
const PAIR = [5.65, 8.85] as const;
const PICTURE_HEIGHT = 1.7;
const PLACE = { floor: FLOOR, ceiling: CEILINGS[0], isInTheDark: true };

export const PIXELS_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'pixels-gallery', visibleRooms: ['pixels-gallery', 'pixels-corridor'], isDark: true },
    blocks: [
        ...shell.blocks,
        // The doorway's sill
        createSlab('slate', ROOMS, [EAST_X, EAST_X + WALL_THICKNESS], DOORWAY_ALONG, FLOOR),
        ...createDoorwayBlocks(DOORWAY),
        ...[-1.6, 1.6].flatMap((across) => createBench(ROOMS, { x: MIDDLE.x + across, z: MIDDLE.z, floor: FLOOR }, 'z')),
    ],
    walkingSurfaces: [...shell.walkingSurfaces, createFloor([EAST_X, EAST_X + WALL_THICKNESS + 0.05], DOORWAY_ALONG, FLOOR)],
    doorways: [],
    // The blue of the lines round the ceiling, on the walls and the floor
    lamps: [-2.6, 2.6].map((across) => ({ x: MIDDLE.x + across, y: FLOOR + 3.6, z: MIDDLE.z, intensity: 3.5, range: 11, colour: 0x4fb3c8 })),
    ceilingPanels: [],
    plants: [],
    artworks: [
        ...hangOnWall({ spots: [{ artwork: MEMORY, fromLeft: PAIR[0], pictureHeight: PICTURE_HEIGHT }, { artwork: CREATURE, fromLeft: PAIR[1], pictureHeight: PICTURE_HEIGHT }], leftEnd: { x: EAST_X, z: SOUTH_Z }, facing: NORTH, ...PLACE }),
        ...hangOnWall({ spots: [{ artwork: WATERFALL, fromLeft: PAIR[0], pictureHeight: PICTURE_HEIGHT }, { artwork: FIRE, fromLeft: PAIR[1], pictureHeight: PICTURE_HEIGHT }], leftEnd: { x: WEST_X, z: SOUTH_Z }, facing: EAST, ...PLACE }),
        ...hangOnWall({ spots: [{ artwork: FEW_COLOURS, fromLeft: PAIR[0], pictureHeight: PICTURE_HEIGHT }, { artwork: BEAM, fromLeft: PAIR[1], pictureHeight: PICTURE_HEIGHT }], leftEnd: { x: WEST_X, z: NORTH_Z }, facing: SOUTH, ...PLACE }),
    ],
    arrival: { x: EAST_X - 1.2, z: MIDDLE.z, floor: FLOOR, heading: WEST },
    middle: MIDDLE,
};
