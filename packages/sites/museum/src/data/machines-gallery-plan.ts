import { type Artwork, CAM, CLOCK, GALTON_BOARD, LOCK, WALKER } from '../artworks';
import { type Block, createBlock } from './block';
import { LOWER_FLOOR, NORTH, SOUTH, WALL_THICKNESS } from './constants';
import { createDoorwayBlocks, createDoorwayInWall, createDoorwayOpening, type Doorway } from './doorway';
import { type FloorPoint, type Frame, toMuseum } from './frame';
import { createFloor, createRoundBench, createSlab } from './furniture';
import { COLUMN_GAP, COLUMN_WIDTH } from './hung-artwork';
import { MACHINES_PASSAGE_END } from './machines-corridor-plan';
import type { GalleryPlan, RoomId, WalkingSurface } from './room-plan';
import { CEILING_THICKNESS } from './skylight';
import { createWall } from './wall';
import { hangOnTurnedWall } from './wall-spot';

// The Machines gallery is below the ground, to the south west of the Lower
// Hall. It has the shape of a gear wheel. The wall's six teeth point in, and
// the visitor comes in through one of the gaps between them. A picture hangs
// at the back of each of the other five. Over the middle is a shallow dome.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['machines-gallery'];
/** The passage shows its walls too, from the other side. */
const WALL_ROOMS: readonly RoomId[] = ['machines-gallery', 'machines-corridor'];
const FLOOR = LOWER_FLOOR;
const CEILING = FLOOR + 3.4;
const LOOK = 'ochre';
const GAP_COUNT = 6;
/** Half how wide a gap is, how far its back is from the middle of the room, and how far out the ends of the teeth are. */
const GAP_HALF = 1.78;
const BACK_OUT = 6.2;
const TEETH_OUT = 5.15;
/** Where a gap's sides meet the ends of the teeth, straight out from the middle, and half how far round the gap goes there. */
const SIDE_OUT = Math.sqrt(TEETH_OUT ** 2 - GAP_HALF ** 2);
const GAP_ANGLE = Math.asin(GAP_HALF / TEETH_OUT);
const MIDDLE: FloorPoint = { x: MACHINES_PASSAGE_END.x, z: MACHINES_PASSAGE_END.z + WALL_THICKNESS - 0.02 + BACK_OUT };
/** The way out from the middle through each gap, clockwise from the doorway's. */
const HEADINGS = Array.from({ length: GAP_COUNT }, (_, i) => NORTH + (i * 2 * Math.PI) / GAP_COUNT);
const CORNER_OUT = Math.hypot(BACK_OUT, GAP_HALF);
const DOME_RADIUS = 3.1;
const DOME_RISE = 0.85;

const DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Machines', rooms: ROOMS, frame: createBack(NORTH), along: GAP_HALF, floor: FLOOR, width: 1.8, height: 2.4, hasNameOver: false });
/** The same doorway from the passage. */
const WAY_IN: Doorway = createDoorwayInWall({
    gallery: 'Machines', rooms: ['machines-corridor'], frame: createBack(NORTH), along: GAP_HALF, floor: FLOOR, width: 1.8, height: 2.4, hasNameOver: false, isOnLowSide: true,
});
/** What hangs in each gap, clockwise from the one after the doorway, and how tall it is. The walking machine is across from the doorway. */
const PICTURES: readonly { readonly artwork: Artwork; readonly pictureHeight: number }[] = [
    { artwork: CLOCK, pictureHeight: 1.8 }, { artwork: CAM, pictureHeight: 1.6 }, { artwork: WALKER, pictureHeight: 1.5 }, { artwork: LOCK, pictureHeight: 1.48 }, { artwork: GALTON_BOARD, pictureHeight: 1.75 },
];

export const MACHINES_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'machines-gallery', visibleRooms: ['machines-gallery', 'machines-corridor'] },
    blocks: [
        ...HEADINGS.flatMap(createGap),
        ...HEADINGS.flatMap(createToothEnd),
        // It runs on under the walls, where nothing sees that it's round
        createSlab('slate', ROOMS, [0, 2 * Math.PI * CORNER_OUT], [0, CORNER_OUT], FLOOR, { ...MIDDLE, turn: 0, radius: CORNER_OUT }),
        // The doorway's sill, since the round floor stops short of the passage there
        createSlab('slate', ROOMS, [MIDDLE.x - 1, MIDDLE.x + 1], [MIDDLE.z - BACK_OUT - WALL_THICKNESS, MIDDLE.z - BACK_OUT + 0.1], FLOOR - 0.001),
        createBlock({
            look: 'plaster', rooms: ROOMS, frame: { ...MIDDLE, turn: 0, radius: CORNER_OUT + 0.1 }, x: [0, 2 * Math.PI * (CORNER_OUT + 0.1)],
            y: [CEILING, CEILING + CEILING_THICKNESS], z: [0, CORNER_OUT + 0.1 - DOME_RADIUS],
        }),
        // A line of light where the dome starts. It's wide enough to cover the edges of the ceiling and the dome, whose flat sides don't quite meet
        createBlock({ look: 'glow', rooms: ROOMS, frame: { ...MIDDLE, turn: 0, radius: DOME_RADIUS }, x: [0, 2 * Math.PI * DOME_RADIUS], y: [CEILING - 0.02, CEILING + 0.05], z: [-0.03, 0.05], isPassable: true }),
        ...[DOORWAY, WAY_IN].flatMap(createDoorwayBlocks),
        ...createRoundBench(ROOMS, { ...MIDDLE, floor: FLOOR }, 1.15),
    ],
    walkingSurfaces: [
        createFloor([0, 2 * Math.PI * TEETH_OUT], [0, TEETH_OUT], FLOOR, { ...MIDDLE, turn: 0, radius: TEETH_OUT }),
        ...HEADINGS.map(createGapFloor),
        // Through the doorway
        createFloor([MIDDLE.x - 0.9, MIDDLE.x + 0.9], [MIDDLE.z - BACK_OUT - WALL_THICKNESS - 0.05, MIDDLE.z - BACK_OUT], FLOOR),
    ],
    doorways: [WAY_IN],
    lamps: [0, 1, 2].map((i) => ({ ...toMuseum({ ...MIDDLE, turn: SOUTH + (i * 2 * Math.PI) / 3 }, 2.6, 0, { x: 0, z: 0 }), y: FLOOR + 3.1, intensity: 8, range: 8 })),
    ceilingPanels: [],
    plants: [],
    artworks: PICTURES.flatMap((picture, i) => hangOnTurnedWall({
        // Its label is on its right, and the two together are in the middle
        spots: [{ ...picture, fromLeft: GAP_HALF - (COLUMN_GAP + COLUMN_WIDTH) / 2 }], frame: createBack(HEADINGS[i + 1]), floor: FLOOR, ceiling: CEILING,
    })),
    curvedCeilings: [{ kind: 'dome', look: 'plaster', rooms: ROOMS, ...MIDDLE, radius: DOME_RADIUS, holeRadius: 0, base: CEILING, rise: DOME_RISE }],
    arrival: { x: MIDDLE.x, z: MIDDLE.z - BACK_OUT + 1.2, floor: FLOOR, heading: SOUTH },
    middle: MIDDLE,
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the frame of the wall at the back of a gap. It runs from left to right, for someone who faces it. */
function createBack(heading: number): Frame {
    const turn = heading + Math.PI / 2;
    return { ...toMuseum({ ...MIDDLE, turn: heading }, BACK_OUT, -GAP_HALF, { x: 0, z: 0 }), turn };
}

/** Creates a gap's back wall, and its two sides. The doorway is in the first gap. */
function createGap(heading: number): Block[] {
    const y = [FLOOR - 0.3, CEILING + 0.05] as const;
    const length = BACK_OUT - SIDE_OUT;
    const out: Frame = { ...MIDDLE, turn: heading };
    const left: Frame = { ...toMuseum(out, SIDE_OUT, -GAP_HALF, { x: 0, z: 0 }), turn: heading };
    const right: Frame = { ...toMuseum(out, BACK_OUT, GAP_HALF, { x: 0, z: 0 }), turn: heading + Math.PI };
    return [
        ...createWall({
            rooms: WALL_ROOMS, frame: createBack(heading), axis: 'x', along: [-WALL_THICKNESS, 2 * GAP_HALF + WALL_THICKNESS], lowSide: -WALL_THICKNESS, y, look: LOOK,
            openings: heading === NORTH ? [createDoorwayOpening(DOORWAY)] : [], skirtings: [{ side: 'high', floor: FLOOR, along: [0, 2 * GAP_HALF] }],
        }),
        ...[left, right].flatMap((frame) => createWall({ rooms: ROOMS, frame, axis: 'x', along: [0, length], lowSide: -WALL_THICKNESS, y, look: LOOK, skirtings: [{ side: 'high', floor: FLOOR }] })),
    ];
}

/** Creates the end of the tooth that's clockwise from a gap. */
function createToothEnd(heading: number): Block[] {
    const length = ((2 * Math.PI) / GAP_COUNT - 2 * GAP_ANGLE) * TEETH_OUT;
    return createWall({
        rooms: ROOMS, frame: { ...MIDDLE, turn: heading + GAP_ANGLE, radius: TEETH_OUT }, axis: 'x', along: [0, length], lowSide: -WALL_THICKNESS, y: [FLOOR - 0.3, CEILING + 0.05], look: LOOK,
        skirtings: [{ side: 'high', floor: FLOOR }],
    });
}

function createGapFloor(heading: number): WalkingSurface {
    return createFloor([SIDE_OUT - 0.1, BACK_OUT], [-GAP_HALF, GAP_HALF], FLOOR, { ...MIDDLE, turn: heading });
}
