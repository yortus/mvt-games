/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, Material3D, PlaneGeometry } from '@pixi/3d';
import { ROOM_PLANS, type RoomId } from '../data';
import { createFootprintsTexture } from './footprints-texture';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ViewpointsViewBindings {
    /** Whether any of `rooms` is shown. */
    readonly isAnyRoomShown: (rooms: readonly RoomId[]) => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The footprints on the floor. Each pair marks a place to stand, for something that looks right only from there. They're flat stickers. */
export function ViewpointsView({ isAnyRoomShown }: ViewpointsViewBindings): Container3D {
    const texture = createFootprintsTexture();
    const plane = new PlaneGeometry({ width: SIZE, height: SIZE, flipV: true });
    const vinyl = new Material3D({ baseColorTexture: texture, roughness: 0.8, alphaMode: 'blend' });
    return (
        <group owns={[texture, plane, vinyl]}>
            {ROOM_PLANS.flatMap(({ room, viewpoints = [] }) => {
                const rooms = [room.id];
                return viewpoints.map(({ x, z, floor, heading }) => (
                    <group x={x} y={floor + STANDOFF} z={z} rotationY={-Math.PI / 2 - heading} visible={() => isAnyRoomShown(rooms)}>
                        <mesh geometry={plane} material={vinyl} castShadow={false} rotationX={-Math.PI / 2} />
                    </group>
                ));
            })}
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How wide a sticker is, in metres. */
const SIZE = 0.62;
/** How far a sticker is above the floor, so that the floor never shows through it from far away. */
const STANDOFF = 0.004;
