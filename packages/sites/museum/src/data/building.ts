import { MAP, TICKET_MACHINE } from '../fittings';
import { ATRIUM_PLAN } from './atrium-plan';
import type { Block, BlockLook, FloorLook } from './block';
import { type Box, listBoxes } from './box';
import { CHAOS_CORRIDOR_PLAN } from './chaos-corridor-plan';
import { CHAOS_GALLERY_PLAN } from './chaos-gallery-plan';
import type { CurvedCeiling, Rib } from './curved-ceiling';
import type { Doorway } from './doorway';
import { ENTRANCE_PLAN } from './entrance-plan';
import { FILM_CORRIDOR_PLAN } from './film-corridor-plan';
import { FILM_GALLERY_PLAN } from './film-gallery-plan';
import { createHungArtwork, type HungArtwork } from './hung-artwork';
import { LOGIC_CORRIDOR_PLAN } from './logic-corridor-plan';
import { LOGIC_GALLERY_PLAN } from './logic-gallery-plan';
import { LOWER_HALL_PLAN } from './lower-hall-plan';
import { LOWER_STAIRS_PLAN } from './lower-stairs-plan';
import { MACHINES_CORRIDOR_PLAN } from './machines-corridor-plan';
import { MACHINES_GALLERY_PLAN } from './machines-gallery-plan';
import { MATHEMATICS_CORRIDOR_PLAN } from './mathematics-corridor-plan';
import { MATHEMATICS_GALLERY_PLAN } from './mathematics-gallery-plan';
import { NATURE_CORRIDOR_PLAN } from './nature-corridor-plan';
import { NATURE_GALLERY_PLAN } from './nature-gallery-plan';
import { NIGHT_CORRIDOR_PLAN } from './night-corridor-plan';
import { NIGHT_ROOM_PLAN } from './night-room-plan';
import { PAINTING_CORRIDOR_PLAN } from './painting-corridor-plan';
import { PAINTING_GALLERY_PLAN } from './painting-gallery-plan';
import { PIXELS_CORRIDOR_PLAN } from './pixels-corridor-plan';
import { PIXELS_GALLERY_PLAN } from './pixels-gallery-plan';
import type { Room, RoomId, RoomPlan, WalkingSurface } from './room-plan';
import { createLabelStand } from './sculpture-label';
import { ILLUSIONS_CORRIDOR_PLAN } from './illusions-corridor-plan';
import { ILLUSIONS_GALLERY_PLAN } from './illusions-gallery-plan';
import { SOUND_CORRIDOR_PLAN } from './sound-corridor-plan';
import { SOUND_GALLERY_PLAN } from './sound-gallery-plan';

// The whole museum. North is -z, and the visitor comes in from the south.
//
//                          _______
//                  .------( Night )
//                 /        (_____)        The atrium is an oval, with a flight
//              .-' '-.                    of stairs curving up each side of its
//             / stairs \                   north end. An S-shaped corridor goes
//     .------|         |---------.        to Chaos, and one that bends right
//   _/       | atrium  |          \       goes to Mathematics.
//  (  )      |         |         _|_
//  (Chaos)    \       /        ( Maths )
//   (__)       '-| |-'          (___)
//             | entrance |
//              '--------'
//
// Upstairs, a balcony runs round the atrium, with four more doorways. Nature
// is a round room, to the north west. Film widens like a fan toward its
// screen, to the north east, and Painting is a long gallery to the south of
// it. All three stand on pillars. Logic is over the entrance.
//
// Downstairs, the Lower Hall is a round hall under the atrium's glass floor.
// Illusions is to the south of it, under the entrance, Pixels is to the west,
// Machines is to the south west, and Sound is to the east. One way down is
// from the atrium, under the west flight of stairs. The other is to the east
// of the entrance, and comes out by Illusions.

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A block that a visitor walks on, such as a slab or a stair's tread. */
export interface Floor extends Block {
    readonly look: FloorLook;
}

/** A straight part of a block that keeps the visitor out. */
export type Obstacle = Box;

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** Every room's plan. Where the floors of two rooms overlap, as they do in a doorway, a place is in the first of them. */
export const ROOM_PLANS: readonly RoomPlan[] = [
    ENTRANCE_PLAN, ATRIUM_PLAN, CHAOS_CORRIDOR_PLAN, CHAOS_GALLERY_PLAN, MATHEMATICS_CORRIDOR_PLAN, MATHEMATICS_GALLERY_PLAN,
    NATURE_CORRIDOR_PLAN, NATURE_GALLERY_PLAN, LOGIC_GALLERY_PLAN, LOGIC_CORRIDOR_PLAN,
    NIGHT_ROOM_PLAN, NIGHT_CORRIDOR_PLAN, PAINTING_CORRIDOR_PLAN, PAINTING_GALLERY_PLAN, FILM_CORRIDOR_PLAN, FILM_GALLERY_PLAN,
    ILLUSIONS_CORRIDOR_PLAN, ILLUSIONS_GALLERY_PLAN, LOWER_HALL_PLAN, LOWER_STAIRS_PLAN, PIXELS_CORRIDOR_PLAN, PIXELS_GALLERY_PLAN,
    SOUND_CORRIDOR_PLAN, SOUND_GALLERY_PLAN, MACHINES_CORRIDOR_PLAN, MACHINES_GALLERY_PLAN,
];

export const ROOMS: readonly Room[] = ROOM_PLANS.map((plan) => plan.room);
/** Everything that the building is made of, and the stands that hold the sculptures' labels. */
export const BLOCKS: readonly Block[] = ROOM_PLANS.flatMap(({ room, blocks, sculptureLabels = [], outsideSeenFrom }) => [
    ...blocks.map((block) => showFrom(block, outsideSeenFrom)),
    ...sculptureLabels.flatMap((label) => createLabelStand([room.id], label)),
]);
/** Its curved ceilings, and the bars under its glass roof. */
export const CURVED_CEILINGS: readonly CurvedCeiling[] = ROOM_PLANS.flatMap(({ curvedCeilings = [], outsideSeenFrom }) => curvedCeilings.map((each) => showFrom(each, outsideSeenFrom)));
export const RIBS: readonly Rib[] = ROOM_PLANS.flatMap(({ ribs = [], outsideSeenFrom }) => ribs.map((each) => showFrom(each, outsideSeenFrom)));
/** What the visitor can't walk through, in straight parts. */
export const OBSTACLES: readonly Obstacle[] = BLOCKS.filter((block) => block.isPassable !== true).flatMap(listBoxes);
/** The parts of the building that a visitor's feet touch. */
export const FLOORS: readonly Floor[] = BLOCKS.filter(isFloor);
export const WALKING_SURFACES: readonly WalkingSurface[] = ROOM_PLANS.flatMap((plan) => plan.walkingSurfaces);
export const DOORWAYS: readonly Doorway[] = ROOM_PLANS.flatMap((plan) => plan.doorways);
/** Every artwork, in the order the visitor is likely to come to them, and the things in the entrance that work as an artwork does. */
export const HUNG_ARTWORKS: readonly HungArtwork[] = ROOM_PLANS
    .flatMap(({ room, artworks }) => artworks.map((spot) => ({ spot, room: room.id })))
    .map(({ spot, room }, index) => createHungArtwork(spot, room, index));
/** The artworks alone, without the map and the ticket machine. */
export const EXHIBITS: readonly HungArtwork[] = HUNG_ARTWORKS.filter(({ artwork }) => artwork !== MAP && artwork !== TICKET_MACHINE);

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns something of a room's that also shows from the rooms whose windows look out on it. */
function showFrom<T extends { readonly rooms: readonly RoomId[] }>(part: T, others: readonly RoomId[] = []): T {
    return others.length === 0 ? part : { ...part, rooms: [...new Set([...part.rooms, ...others])] };
}

/** A floor is passable, since a block that isn't would keep the visitor's circle out of it. That leaves out a stone column. */
function isFloor(block: Block): block is Floor {
    return block.isPassable === true && isFloorLook(block.look);
}

function isFloorLook(look: BlockLook): look is FloorLook {
    return look === 'stone' || look === 'oak' || look === 'slate' || look === 'pool' || look === 'pane';
}
