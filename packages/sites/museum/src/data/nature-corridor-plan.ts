import { MAYA_TEMPLES } from '../artworks';
import { NATURE_DOORWAY } from './atrium-plan';
import { FIRST_FLOOR, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { type Frame, toMuseum } from './frame';
import { createFloor, createPlinth, createSlab } from './furniture';
import { createPassage } from './passage';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import type { Skylight } from './skylight';
import { hangInCurve, writeInCurve } from './wall-spot';

// The corridor to the Nature gallery, west of the balcony. It's a quarter of
// a circle, which turns from west to north under a row of skylights.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['nature-corridor'];
const FLOOR = FIRST_FLOOR;
const WIDTH = 3;
const CEILING = FLOOR + 3.4;
const RADIUS = 8.5;
/** From the atrium round to the gallery, with the outer wall on the south and the west. */
const BEND: Frame = { x: -8.3, z: 1 - RADIUS, turn: Math.PI / 2, radius: RADIUS };
const LENGTH = (Math.PI / 2) * RADIUS;

/** Where the corridor ends, at the gallery's wall: the middle of it. */
export const NATURE_CORRIDOR_END = { x: BEND.x - RADIUS + WIDTH / 2, z: BEND.z } as const;

/** The two sculptures, on the inside of the bend. */
export const SEED_HEAD_SPOT: FloorSpot = { ...toMuseum(BEND, 5, 2.15, { x: 0, z: 0 }), floor: FLOOR };
export const SHELL_SPOT: FloorSpot = { ...toMuseum(BEND, 11, 2.15, { x: 0, z: 0 }), floor: FLOOR };

const SKYLIGHTS: readonly Skylight[] = [1.8, 4.4, 7, 9.6, 12.1].map((x) => ({ x: [x - 0.75, x + 0.75], z: [0.75, 2.15] }));
const passage = createPassage({ rooms: ROOMS, width: WIDTH, floor: FLOOR, ceiling: CEILING, intoWallAtEnd: 0.3, parts: [{ frame: BEND, length: LENGTH, skylights: SKYLIGHTS }] });
const picture = hangInCurve({ spots: [{ artwork: MAYA_TEMPLES, fromLeft: 8.6, pictureHeight: 1.2 }], frame: BEND, rooms: ROOMS, look: 'plaster', floor: FLOOR, ceiling: CEILING, hasLights: false });
const words = writeInCurve({
    frame: BEND, along: 3.6, rooms: ROOMS, look: 'plaster', floor: FLOOR, width: 1.5,
    title: 'Nature',
    text: 'Flocks, leaves, rivers and animal markings all have recognisable forms, and scientists have long asked how these arise. In many cases a few simple rules, acting only between close neighbours, turn out to be enough. D\'Arcy Thompson made a related argument about growth in 1917, long before computers could be used to test it. The works here are based on research carried out since then.',
});

export const NATURE_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'nature-corridor',
        visibleRooms: ['nature-corridor', 'nature-gallery', 'atrium', 'entrance', 'mathematics-corridor', 'logic-corridor', 'painting-corridor', 'film-corridor'],
    },
    blocks: [
        ...passage.blocks,
        ...picture.panels,
        words.panel,
        createSlab('oak', ROOMS, [-8.3, -8], createDoorwayOpening(NATURE_DOORWAY).along, FLOOR),
        ...createDoorwayBlocks({ ...NATURE_DOORWAY, rooms: ROOMS, x: -8.3, facing: WEST }),
        ...[SEED_HEAD_SPOT, SHELL_SPOT].map((spot) => createPlinth(ROOMS, spot)),
    ],
    walkingSurfaces: [...passage.walkingSurfaces, createFloor([-8.35, -8], createDoorwayOpening(NATURE_DOORWAY).along, FLOOR)],
    doorways: [],
    // Low, where they don't light a spot on the ceiling
    lamps: [3, 9.5].map((x) => ({ ...toMuseum(BEND, x, 1.5, { x: 0, z: 0 }), y: FLOOR + 1.9, intensity: 4, range: 6 })),
    ceilingPanels: [],
    plants: [],
    artworks: picture.artworks,
    wallTexts: [words.wallText],
    outsideSeenFrom: ['chaos-corridor', 'atrium'],
    sculptureLabels: [{
        title: 'Globe of Seeds',
        text: 'Each seed is set about 137.5 degrees round from the one before, a little over a third of a turn. This is known as the golden angle. The leaves on many stems are spaced by the same amount, which leaves few of them directly above one another. The spirals that the eye picks out are an effect of the spacing.',
        ...placeLabel({ beside: SEED_HEAD_SPOT, facing: BEND.turn + 5 / RADIUS - Math.PI / 4 }),
    }, {
        title: 'Spiral Shell',
        text: 'A sea snail enlarges its shell only at the open end. Because it widens by the same proportion with every turn, the shell keeps its shape as the animal grows. Henry Moseley, a clergyman and professor at King\'s College London, measured many specimens and published the geometry of the curve in 1838.',
        ...placeLabel({ beside: SHELL_SPOT, facing: BEND.turn + 11 / RADIUS - Math.PI / 4 }),
    }],
};
