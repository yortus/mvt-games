import type { Block } from './block';
import { type FloorPoint, toMuseum } from './frame';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A straight box, which may be turned. It's what a block is to the visitor, who can't walk through it, and to light, which it stops. */
export interface Box {
    /** The middle of its foot. */
    readonly x: number;
    readonly z: number;
    /** The way its length runs, and the cosine and sine of that. */
    readonly turn: number;
    readonly cos: number;
    readonly sin: number;
    readonly halfLength: number;
    readonly halfWidth: number;
    readonly minY: number;
    readonly maxY: number;
    /** How far any part of it is from its middle, as seen from above. */
    readonly reach: number;
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Returns the straight boxes that make up a block. One that's bent is cut into short lengths, so each is hardly different from a straight one. */
export function listBoxes({ frame, minX, maxX, minY, maxY, minZ, maxZ }: Block): Box[] {
    const width = maxZ - minZ;
    if (frame?.radius === undefined) {
        toMuseum(frame, (minX + maxX) / 2, (minZ + maxZ) / 2, middle);
        return [createBox(middle, frame?.turn ?? 0, maxX - minX, width, minY, maxY)];
    }
    const { radius, turn } = frame;
    const sweep = (maxX - minX) / radius;
    const pieces = Math.max(1, Math.ceil(sweep / Math.min(LONGEST_ANGLE, LONGEST / radius)));
    const boxes: Box[] = [];
    // A straight side cuts inside its circle, so each is as long as the outer side is there, and as far out as the middle of it
    const outer = radius - minZ;
    const length = 2 * outer * Math.tan(sweep / pieces / 2);
    for (let i = 0; i < pieces; i++) {
        const x = minX + ((maxX - minX) * (i + 0.5)) / pieces;
        toMuseum(frame, x, (minZ + maxZ) / 2, middle);
        boxes.push(createBox(middle, turn + x / radius + Math.PI / 2, length, width, minY, maxY));
    }
    return boxes;
}

/** Whether a point is inside a box. */
export function isInBox(box: Box, x: number, y: number, z: number): boolean {
    if (y <= box.minY || y >= box.maxY) return false;
    const dx = x - box.x;
    const dz = z - box.z;
    return Math.abs(dx * box.cos + dz * box.sin) < box.halfLength && Math.abs(dz * box.cos - dx * box.sin) < box.halfWidth;
}

/**
 * Returns how far along a line a box is, where (`toX`, `toY`, `toZ`) is one
 * step along it, or Infinity if the line misses it. It's 0 from inside the
 * box.
 */
export function measureToBox(box: Box, x: number, y: number, z: number, toX: number, toY: number, toZ: number): number {
    const dx = x - box.x;
    const dz = z - box.z;
    const along = dx * box.cos + dz * box.sin;
    const across = dz * box.cos - dx * box.sin;
    const toAlong = toX * box.cos + toZ * box.sin;
    const toAcross = toZ * box.cos - toX * box.sin;
    const x1 = (-box.halfLength - along) / toAlong;
    const x2 = (box.halfLength - along) / toAlong;
    const y1 = (box.minY - y) / toY;
    const y2 = (box.maxY - y) / toY;
    const z1 = (-box.halfWidth - across) / toAcross;
    const z2 = (box.halfWidth - across) / toAcross;
    const enter = Math.max(Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2));
    const leave = Math.min(Math.max(x1, x2), Math.max(y1, y2), Math.max(z1, z2));
    if (leave < 0 || enter > leave) return Infinity;
    return Math.max(0, enter);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The longest that a straight piece of a bent block can be, in metres and in radians. */
const LONGEST = 0.8;
const LONGEST_ANGLE = Math.PI / 6;
const middle: FloorPoint = { x: 0, z: 0 };

function createBox({ x, z }: FloorPoint, turn: number, length: number, width: number, minY: number, maxY: number): Box {
    return {
        x, z, turn, cos: Math.cos(turn), sin: Math.sin(turn), halfLength: length / 2, halfWidth: width / 2, minY, maxY, reach: Math.hypot(length, width) / 2,
    };
}
