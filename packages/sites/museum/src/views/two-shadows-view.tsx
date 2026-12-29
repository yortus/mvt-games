/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, FlatMaterial, Material3D, PlaneGeometry } from '@pixi/3d';
import { PLINTH_HEIGHT, TWO_SHADOWS_SPOT, TWO_SHADOWS_WALLS } from '../data';
import { createShadowTexture, createTwoShadowsGeometry, SHADOW_BORDER, type ShadowAnimal, TWO_SHADOWS_SIZE } from './two-shadows-geometry';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TwoShadowsViewBindings {
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A block on a plinth in a corner. Its shadow is a rabbit on one wall, and a duck on the other. */
export function TwoShadowsView({ isShown }: TwoShadowsViewBindings): Container3D {
    const { x, z, floor } = TWO_SHADOWS_SPOT;
    const block = createTwoShadowsGeometry();
    const wood = new Material3D({ baseColor: 0xffffff, roughness: 0.6, vertexColors: true });
    return (
        <group y={floor + PLINTH_HEIGHT} visible={isShown} owns={[block, wood]}>
            <mesh geometry={block} material={wood} castShadow={false} x={x} z={z} />
            <ShadowView animal="rabbit" x={x} z={TWO_SHADOWS_WALLS.southZ - SHADOW_STANDOFF} rotationY={Math.PI} />
            <ShadowView animal="duck" x={TWO_SHADOWS_WALLS.eastX - SHADOW_STANDOFF} z={z} rotationY={-Math.PI / 2} />
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far a shadow is from its wall, so that the wall never shows through it from far away. */
const SHADOW_STANDOFF = 0.012;

interface ShadowViewBindings {
    readonly animal: ShadowAnimal;
    /** The middle of the shadow, on its wall, and the way it's turned to face out from the wall. */
    readonly x: number;
    readonly z: number;
    readonly rotationY: number;
}

/**
 * One of the block's shadows, level with the block. It's a picture, since the
 * museum's lamps don't cast shadows.
 */
function ShadowView({ animal, x, z, rotationY }: ShadowViewBindings): Container3D {
    const texture = createShadowTexture(animal);
    const size = TWO_SHADOWS_SIZE / (1 - 2 * SHADOW_BORDER);
    const plane = new PlaneGeometry({ width: size, height: size, flipV: true });
    const material = new FlatMaterial({ baseColorTexture: texture, alphaMode: 'blend', extraBits: [UNDO_ACES_BIT] });
    return (
        <mesh
            geometry={plane}
            material={material}
            castShadow={false}
            x={x}
            y={TWO_SHADOWS_SIZE / 2}
            z={z}
            rotationY={rotationY}
            owns={[texture, plane, material]}
        />
    );
}
