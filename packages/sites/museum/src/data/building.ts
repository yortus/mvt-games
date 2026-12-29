import { ATRIUM_PLAN } from './atrium-plan';
import type { Block, BlockLook, FloorLook } from './block';
import { CHAOS_CORRIDOR_PLAN } from './chaos-corridor-plan';
import { CHAOS_GALLERY_PLAN } from './chaos-gallery-plan';
import type { Doorway } from './doorway';
import { ENTRANCE_PLAN } from './entrance-plan';
import { FILM_CORRIDOR_PLAN } from './film-corridor-plan';
import { FILM_GALLERY_PLAN } from './film-gallery-plan';
import { createHungArtwork, type HungArtwork } from './hung-artwork';
import { LOGIC_CORRIDOR_PLAN } from './logic-corridor-plan';
import { LOGIC_GALLERY_PLAN } from './logic-gallery-plan';
import { MATHEMATICS_CORRIDOR_PLAN } from './mathematics-corridor-plan';
import { MATHEMATICS_GALLERY_PLAN } from './mathematics-gallery-plan';
import { NATURE_CORRIDOR_PLAN } from './nature-corridor-plan';
import { NATURE_GALLERY_PLAN } from './nature-gallery-plan';
import { NIGHT_CORRIDOR_PLAN } from './night-corridor-plan';
import { NIGHT_ROOM_PLAN } from './night-room-plan';
import { PAINTING_CORRIDOR_PLAN } from './painting-corridor-plan';
import { PAINTING_GALLERY_PLAN } from './painting-gallery-plan';
import type { Room, RoomPlan, WalkingSurface } from './room-plan';
import { SEEING_CORRIDOR_PLAN } from './seeing-corridor-plan';
import { SEEING_GALLERY_PLAN } from './seeing-gallery-plan';

// The whole museum. North is -z, and the visitor comes in from the south.
//
//                +---+-----------------+
//                |   +   Night Room    |
//                |   +-----------------+
//                |   |
//                ++ ++-----------------+
//                |      staircase      |
//    +-----------+                     +-----------+
//    | corridor                           corridor |
//    |   +-------+       atrium        +-------+   |
//    |   |       +-----+         +-----+       |   |
//    |   |             | entrance|             |   |
//  +-+   +-+           +---------+           +-+   +-+
//  | Chaos |               path              | Maths |
//  +-------+                                 +-------+
//
// Upstairs, a balcony runs round three sides of the atrium, with four more
// doorways. The Nature gallery and its corridor are right above Chaos, and
// the Painting gallery and its corridor are right above Mathematics. The
// Logic gallery is over the entrance, and stands out over the path. The Film
// gallery stands on pillars in the garden, to the north east.
//
// Downstairs, the Seeing gallery is under the entrance and the south end of
// the atrium. The stairs down to it are between the entrance and Mathematics.

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A block that a visitor walks on, such as a slab or a stair's tread. */
export interface Floor extends Block {
    readonly look: FloorLook;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/**
 * Every room's plan. The first room that holds a place is the one that it's in. The corridor to the Logic gallery bends round it, so the gallery comes
 * first.
 */
export const ROOM_PLANS: readonly RoomPlan[] = [
    ENTRANCE_PLAN, ATRIUM_PLAN, CHAOS_CORRIDOR_PLAN, CHAOS_GALLERY_PLAN, MATHEMATICS_CORRIDOR_PLAN, MATHEMATICS_GALLERY_PLAN,
    NATURE_CORRIDOR_PLAN, NATURE_GALLERY_PLAN, LOGIC_GALLERY_PLAN, LOGIC_CORRIDOR_PLAN,
    NIGHT_ROOM_PLAN, NIGHT_CORRIDOR_PLAN, PAINTING_CORRIDOR_PLAN, PAINTING_GALLERY_PLAN, FILM_CORRIDOR_PLAN, FILM_GALLERY_PLAN,
    SEEING_CORRIDOR_PLAN, SEEING_GALLERY_PLAN,
];

export const ROOMS: readonly Room[] = ROOM_PLANS.map((plan) => plan.room);
/** Everything that the building is made of. */
export const BLOCKS: readonly Block[] = ROOM_PLANS.flatMap((plan) => plan.blocks);
/** The parts of the building that a visitor's feet touch. */
export const FLOORS: readonly Floor[] = BLOCKS.filter(isFloor);
export const WALKING_SURFACES: readonly WalkingSurface[] = ROOM_PLANS.flatMap((plan) => plan.walkingSurfaces);
export const DOORWAYS: readonly Doorway[] = ROOM_PLANS.flatMap((plan) => plan.doorways);
/** Every artwork, in the order the visitor is likely to come to them, and the things in the entrance that work as an artwork does. */
export const HUNG_ARTWORKS: readonly HungArtwork[] = ROOM_PLANS
    .flatMap(({ room, artworks }) => artworks.map((spot) => ({ spot, room: room.id })))
    .map(({ spot, room }, index) => createHungArtwork(spot, room, index));

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A floor is passable, since a block that isn't would keep the visitor's circle out of it. That leaves out a stone column. */
function isFloor(block: Block): block is Floor {
    return block.isPassable === true && isFloorLook(block.look);
}

function isFloorLook(look: BlockLook): look is FloorLook {
    return look === 'stone' || look === 'oak' || look === 'slate' || look === 'pool';
}
