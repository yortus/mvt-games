import { type Block, createBlock } from './block';
import { type Frame, toMuseum } from './frame';
import { createRoundStand, PLINTH_HALF_WIDTH } from './furniture';
import type { FloorSpot, RoomId } from './room-plan';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A sculpture's label, on a slim steel stand beside it. The spot is the foot of the stand. */
export interface SculptureLabel extends FloorSpot {
    readonly title: string;
    readonly text: string;
    /** The way the card faces, toward whoever reads it. */
    readonly facing: number;
    /** Whether it's a dark card with pale letters, for a dark room. Defaults to false. */
    readonly isDark?: boolean;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PlaceLabelOptions {
    /** The sculpture's own spot. */
    readonly beside: FloorSpot;
    /** The side of the sculpture that the label is on, which is also the way it faces. */
    readonly facing: number;
    /** How far out from the sculpture's middle everything round it reaches, such as its stand or a bench. Defaults to a plinth's own size. */
    readonly reach?: number;
    /** How far the stand is to the right of the sculpture's middle, for someone who reads it, so that the card isn't in front of the sculpture. */
    readonly aside?: number;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns where a label's stand goes, just clear of the sculpture's plinth and a little to the right. */
export function placeLabel({ beside: { x, z, floor }, facing, reach, aside = 0.52 }: PlaceLabelOptions): Pick<SculptureLabel, 'x' | 'z' | 'floor' | 'facing'> {
    const cos = Math.cos(facing);
    const sin = Math.sin(facing);
    // A plinth is square, so it reaches further out toward its corners
    const out = (reach ?? PLINTH_HALF_WIDTH * (Math.abs(cos) + Math.abs(sin))) + GAP;
    return { x: x + cos * out + sin * aside, z: z + sin * out - cos * aside, floor, facing };
}

/** Creates a label's stand: a thin round foot, and a post that holds the card. */
export function createLabelStand(rooms: readonly RoomId[], spot: SculptureLabel): Block[] {
    const { x, z, floor, facing } = spot;
    // The frame's z axis points out toward the reader
    const frame: Frame = { x, z, turn: facing - Math.PI / 2 };
    return [
        { ...createRoundStand(rooms, spot, FOOT_RADIUS, FOOT_HEIGHT), look: 'steel', isPassable: true },
        createBlock({ look: 'steel', rooms, frame, x: [-POST_HALF, POST_HALF], y: [floor, floor + CARD_HEIGHT], z: [-POST_HALF, POST_HALF] }),
    ];
}

/** Returns where a visitor stands to read a label. */
export function findReadingPlace({ x, z, facing, floor }: SculptureLabel): FloorSpot {
    return { ...toMuseum({ x, z, turn: facing - Math.PI / 2 }, 0, READING_DISTANCE, { x: 0, z: 0 }), floor };
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How high the middle of the card is, and how far it leans back from upright, so that it faces the eyes of someone who stands at it. */
export const CARD_HEIGHT = 1;
export const CARD_LEAN = (45 * Math.PI) / 180;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far clear of the plinth the post is, which leaves room for the card to lean back. */
const GAP = 0.16;
const POST_HALF = 0.0125;
const FOOT_RADIUS = 0.13;
const FOOT_HEIGHT = 0.012;
const READING_DISTANCE = 0.55;
