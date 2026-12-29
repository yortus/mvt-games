/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, FlatMaterial } from '@pixi/3d';
import { EYE_HEIGHT, IMPOSSIBLE_TRIANGLE_SPOT, IMPOSSIBLE_TRIANGLE_VIEWPOINT, PLINTH_HEIGHT } from '../data';
import { createImpossibleTriangle } from './impossible-triangle-geometry';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ImpossibleTriangleViewBindings {
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Three beams on a plinth that join up as a triangle from the footprints on the floor, and only from there. */
export function ImpossibleTriangleView({ isShown }: ImpossibleTriangleViewBindings): Container3D {
    const { x, z, floor } = IMPOSSIBLE_TRIANGLE_SPOT;
    const geometries = createImpossibleTriangle({
        eye: [IMPOSSIBLE_TRIANGLE_VIEWPOINT.x - x, EYE_HEIGHT - PLINTH_HEIGHT, IMPOSSIBLE_TRIANGLE_VIEWPOINT.z - z],
    });
    const colours = COLOURS.map((baseColor) => new FlatMaterial({ baseColor, extraBits: [UNDO_ACES_BIT] }));
    return (
        <group x={x} y={floor + PLINTH_HEIGHT} z={z} visible={isShown} owns={[...geometries, ...colours]}>
            {geometries.map((geometry, i) => <mesh geometry={geometry} material={colours[i]} castShadow={false} />)}
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** For the faces across each of the beams' directions. */
const COLOURS = [0x1f4e63, 0xf2c14e, 0xd8573c];
