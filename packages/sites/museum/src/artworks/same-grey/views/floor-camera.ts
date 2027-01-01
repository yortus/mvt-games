// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type Vector = readonly [x: number, y: number, z: number];

/** A camera that looks down at a floor of tiles, each one unit across. The floor is at a height of 0. */
export interface FloorCamera {
    readonly place: Vector;
    readonly forward: Vector;
    readonly right: Vector;
    readonly up: Vector;
    /** How far the picture is from the camera, in heights of the picture. */
    readonly focus: number;
    /** Returns where a point of the floor is in the picture, as shares of its size from its top left corner. The picture is square. */
    readonly project: (x: number, z: number) => readonly [x: number, y: number];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FloorCameraOptions {
    /** The way round the floor that it looks from, and how high up, in radians. */
    readonly turn: number;
    readonly tilt: number;
    /** How far it is from the middle of the floor, in tiles. */
    readonly distance: number;
    readonly focus: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFloorCamera({ turn, tilt, distance, focus }: FloorCameraOptions): FloorCamera {
    const forward: Vector = [-Math.cos(tilt) * Math.cos(turn), -Math.sin(tilt), -Math.cos(tilt) * Math.sin(turn)];
    const place: Vector = [-forward[0] * distance, -forward[1] * distance, -forward[2] * distance];
    const right: Vector = [Math.sin(turn), 0, -Math.cos(turn)];
    const up: Vector = [-Math.sin(tilt) * Math.cos(turn), Math.cos(tilt), -Math.sin(tilt) * Math.sin(turn)];
    return {
        place,
        forward,
        right,
        up,
        focus,
        project(x, z) {
            const [offX, offY, offZ] = [x - place[0], -place[1], z - place[2]];
            const depth = offX * forward[0] + offY * forward[1] + offZ * forward[2];
            return [
                0.5 + (focus * (offX * right[0] + offZ * right[2])) / depth,
                0.5 - (focus * (offX * up[0] + offY * up[1] + offZ * up[2])) / depth,
            ];
        },
    };
}
