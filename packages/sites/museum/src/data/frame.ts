// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A set of axes of its own for a part of the building, so that a wall can
 * stand at an angle, or bend round a circle, and still be planned as if it
 * were straight.
 *
 * Without a radius, the axes are turned: x points along `turn`, and z a
 * quarter turn on from it. With one, x is bent into a circle round (`x`,
 * `z`). It runs clockwise, as seen from above, from where `turn` points, and
 * z points in toward the middle. A length along x is then measured on the
 * circle itself.
 */
export interface Frame {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    readonly radius?: number;
}

/** A place on the floor plan. */
export interface FloorPoint {
    x: number;
    z: number;
}

/** A rectangle on a frame's axes, or on the museum's own without a frame. */
export interface FramedArea {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly frame?: Frame;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Writes to `out` where a place on a frame's axes is in the museum. */
export function toMuseum(frame: Frame | undefined, x: number, z: number, out: FloorPoint): FloorPoint {
    if (frame === undefined) {
        out.x = x;
        out.z = z;
        return out;
    }
    const { radius } = frame;
    if (radius === undefined) {
        const cos = Math.cos(frame.turn);
        const sin = Math.sin(frame.turn);
        out.x = frame.x + x * cos - z * sin;
        out.z = frame.z + x * sin + z * cos;
        return out;
    }
    const angle = frame.turn + x / radius;
    out.x = frame.x + (radius - z) * Math.cos(angle);
    out.z = frame.z + (radius - z) * Math.sin(angle);
    return out;
}

/** Writes to `out` where a place in the museum is on a frame's axes. On a circle, x is from 0 up to once round it. */
export function toFrame(frame: Frame | undefined, x: number, z: number, out: FloorPoint): FloorPoint {
    if (frame === undefined) {
        out.x = x;
        out.z = z;
        return out;
    }
    const { radius } = frame;
    const dx = x - frame.x;
    const dz = z - frame.z;
    if (radius === undefined) {
        const cos = Math.cos(frame.turn);
        const sin = Math.sin(frame.turn);
        out.x = dx * cos + dz * sin;
        out.z = dz * cos - dx * sin;
        return out;
    }
    const around = (Math.atan2(dz, dx) - frame.turn) / (2 * Math.PI);
    // A place a hair before the start counts as at the start, rather than all the way round
    const part = around - Math.floor(around + 1e-9);
    out.x = part * 2 * Math.PI * radius;
    out.z = radius - Math.hypot(dx, dz);
    return out;
}

/** Whether a place in the museum is over an area. */
export function isOver(area: FramedArea, x: number, z: number): boolean {
    const { x: atX, z: atZ } = toFrame(area.frame, x, z, scratch);
    return atX >= area.minX && atX <= area.maxX && atZ >= area.minZ && atZ <= area.maxZ;
}

/** Returns the way that the high side of a wall faces, `x` along a frame. That's the inside of a circle. */
export function findFacing(frame: Frame, x: number): number {
    return frame.radius === undefined ? frame.turn + Math.PI / 2 : frame.turn + x / frame.radius + Math.PI;
}

/** Returns the corners of an area in the museum, in order round its edge. A bent edge has a corner every so often along it. */
export function listOutline({ minX, maxX, minZ, maxZ, frame }: FramedArea): FloorPoint[] {
    const pieces = frame?.radius === undefined ? 1 : Math.max(1, Math.ceil((maxX - minX) / frame.radius / OUTLINE_STEP));
    const points: FloorPoint[] = [];
    for (let i = 0; i <= pieces; i++) points.push(toMuseum(frame, minX + ((maxX - minX) * i) / pieces, minZ, { x: 0, z: 0 }));
    for (let i = pieces; i >= 0; i--) points.push(toMuseum(frame, minX + ((maxX - minX) * i) / pieces, maxZ, { x: 0, z: 0 }));
    return points;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const scratch: FloorPoint = { x: 0, z: 0 };
/** How far round a circle it is from one corner of a bent edge to the next, in radians. */
const OUTLINE_STEP = 0.1;
