import { VIAGEM_AO_INFINITO } from '../artworks';
import { CHAOS_DOORWAY } from './atrium-plan';
import { WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { type Frame, toMuseum } from './frame';
import { createFloor, createPlinth, createSlab } from './furniture';
import { createPassage } from './passage';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import type { WallOpening } from './wall';
import { hangInCurve, writeInCurve } from './wall-spot';

// The corridor to the Chaos gallery, west of the atrium. It bends one way and
// then the other, like an S, so the gallery comes into view only at the end.
// Tall windows look out on the garden to the north.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['chaos-corridor'];
const WIDTH = 3;
const CEILING = 3.4;
/** How far round each of its two bends goes, and how far out the outer wall of each is. */
const BEND = (50 * Math.PI) / 180;
const RADIUS = 8;
/** The first bend, from its far end back to the atrium, with its outer wall on the north. */
const FIRST: Frame = { x: -8.3, z: 6, turn: -Math.PI / 2 - BEND, radius: RADIUS };
/** The second, from the first one to the gallery, with its outer wall on the south. */
const SECOND: Frame = {
    x: FIRST.x - 2 * (RADIUS - WIDTH / 2) * Math.sin(BEND), z: FIRST.z - 2 * (RADIUS - WIDTH / 2) * Math.cos(BEND), turn: Math.PI / 2 - BEND, radius: RADIUS,
};
const LENGTH = BEND * RADIUS;

/** Where the corridor ends, at the gallery's wall: the middle of it. */
export const CHAOS_CORRIDOR_END = { x: SECOND.x, z: SECOND.z + RADIUS - WIDTH / 2 } as const;

/** The two sculptures, each on the inside of a bend. */
export const SPONGE_SPOT: FloorSpot = { ...toMuseum(FIRST, 2.9, 2.15, { x: 0, z: 0 }), floor: 0 };
export const ATTRACTOR_SPOT: FloorSpot = { ...toMuseum(SECOND, 4.3, 2.15, { x: 0, z: 0 }), floor: 0 };

const NORTH_WINDOWS: readonly WallOpening[] = [1.3, 3.5, 5.7].map((along) => ({ along: [along - 0.75, along + 0.75], y: [0.6, 2.9] }));
const passage = createPassage({
    rooms: ROOMS, width: WIDTH, floor: 0, ceiling: CEILING,
    parts: [
        { frame: FIRST, length: LENGTH, nearOpenings: NORTH_WINDOWS },
        // The inside of the bend is shorter, so these are wider here than they are in the wall
        { frame: SECOND, length: LENGTH, farOpenings: [1.8, 5.2].map((along): WallOpening => ({ along: [along - 1.05, along + 1.05], y: [0.6, 2.9] })), light: { along: [0.8, LENGTH - 0.8], across: [1.42, 1.58] } },
    ],
});
const picture = hangInCurve({ spots: [{ artwork: VIAGEM_AO_INFINITO, fromLeft: 4.95, pictureHeight: 1.15 }], frame: SECOND, rooms: ROOMS, look: 'plaster', floor: 0, ceiling: CEILING, hasLights: false });
const words = writeInCurve({
    frame: SECOND, along: 1.7, rooms: ROOMS, look: 'plaster', floor: 0, width: 1.5,
    title: 'Chaos',
    text: 'In everyday speech, chaos means disorder. Mathematicians use the word for systems that follow exact rules and yet cannot be predicted far ahead, because the smallest difference at the start grows until it affects everything. The subject developed quickly in the 1960s and 1970s, once computers could repeat a calculation thousands of times and draw the result. This gallery also includes fractals, shapes that show fresh detail however far they are enlarged.',
});

export const CHAOS_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'chaos-corridor',
        visibleRooms: ['chaos-corridor', 'chaos-gallery', 'atrium', 'entrance', 'mathematics-corridor', 'painting-corridor', 'film-corridor', 'illusions-corridor', 'night-corridor', 'lower-stairs'],
    },
    blocks: [
        ...passage.blocks,
        ...picture.panels,
        words.panel,
        // The floor reaches through the doorway from the atrium, and the doorway's surround is on this side too
        createSlab('oak', ROOMS, [-8.3, -8], createDoorwayOpening(CHAOS_DOORWAY).along, 0),
        ...createDoorwayBlocks({ ...CHAOS_DOORWAY, rooms: ROOMS, x: -8.3, facing: WEST }),
        ...[SPONGE_SPOT, ATTRACTOR_SPOT].map((spot) => createPlinth(ROOMS, spot)),
    ],
    walkingSurfaces: [...passage.walkingSurfaces, createFloor([-8.35, -8], createDoorwayOpening(CHAOS_DOORWAY).along, 0)],
    doorways: [],
    lamps: [{ ...toMuseum(SECOND, 3.6, 1.5, { x: 0, z: 0 }), y: 2.8, intensity: 6, range: 7 }],
    ceilingPanels: [],
    plants: [],
    artworks: picture.artworks,
    wallTexts: [words.wallText],
    sculptureLabels: [{
        title: 'Menger Sponge',
        text: 'Karl Menger, an Austrian mathematician, described this solid in 1926. A cube is divided into 27 smaller ones and seven are taken away, and then the same is done to every cube that remains. This one has been cut three times, which leaves 8,000. With each further cut its volume shrinks towards nothing while its surface grows without limit.',
        ...placeLabel({ beside: SPONGE_SPOT, facing: FIRST.turn + 2.9 / RADIUS + Math.PI / 4 }),
    }, {
        title: 'Lorenz Attractor',
        text: 'In 1963 Edward Lorenz, a meteorologist at the Massachusetts Institute of Technology, published three short equations for air that is warmed from below. This tube follows their solution. It circles one wing and then the other, and the number of turns it makes before it crosses over never settles into a pattern.',
        ...placeLabel({ beside: ATTRACTOR_SPOT, facing: SECOND.turn + 4.3 / RADIUS - Math.PI / 4 }),
    }],
};
