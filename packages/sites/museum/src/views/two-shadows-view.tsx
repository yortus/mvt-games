/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CubeGeometry, CylinderGeometry, FlatMaterial, Material3D, type SpotLight } from '@pixi/3d';
import { createReaction } from '@mvtjs/utils';
import { TWO_SHADOWS_LAMP, TWO_SHADOWS_SPOT, TWO_SHADOWS_STAND_HEIGHT, TWO_SHADOWS_STAND_RADIUS } from '../data';
import { listenToTurning } from './listen-to-turning';
import { createTwoShadowsGeometry, TWO_SHADOWS_SIZE } from './two-shadows-geometry';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TwoShadowsViewBindings {
    /** How far the block has turned, in radians. Its shadow is the rabbit at 0, and the duck a quarter of a turn on. */
    readonly turn: () => number;
    /** Whether the visitor is close enough to turn it. */
    readonly isUsable: () => boolean;
    readonly isShown: () => boolean;
    /** Whether the lamp is on. */
    readonly isLit: () => boolean;
    /** The visitor took hold of the block, or let it go. */
    readonly onHeldChanged: (isHeld: boolean) => void;
    /** The visitor turned the block by `radians`. */
    readonly onTurned: (radians: number) => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A block on a turntable, and the lamp that casts its shadow on the wall. As
 * the block turns, the shadow changes from a rabbit to a duck and back. The
 * shadow is a real one, so everything between the lamp and the wall is in it.
 */
export function TwoShadowsView({ turn, isUsable, isShown, isLit, onHeldChanged, onTurned }: TwoShadowsViewBindings): Container3D {
    const { x, z, floor } = TWO_SHADOWS_SPOT;
    const lamp = TWO_SHADOWS_LAMP;
    const block = createTwoShadowsGeometry();
    const wood = new Material3D({ baseColor: 0xffffff, roughness: 0.75, vertexColors: true });
    const disc = new CylinderGeometry({ radiusTop: DISC_RADIUS, radiusBottom: DISC_RADIUS, height: DISC_HEIGHT, radialSegments: 64 });
    const steel = new Material3D({ baseColor: 0x5b5f64, roughness: 0.4, metallic: 0.3 });
    const barrel = new CylinderGeometry({ radiusTop: 0.055, radiusBottom: 0.055, height: BARREL_LENGTH, radialSegments: 24 });
    const lens = new CylinderGeometry({ radiusTop: 0.045, radiusBottom: 0.045, height: 0.004, radialSegments: 24 });
    const arm = new CubeGeometry({ width: lamp.x - lamp.wallX, height: 0.02, depth: 0.02 });
    const plate = new CubeGeometry({ width: 0.02, height: 0.14, depth: 0.08 });
    const black = new Material3D({ baseColor: 0x1f1f22, roughness: 0.5 });
    const glow = new FlatMaterial({ baseColor: 0xfff6e4, extraBits: [UNDO_ACES_BIT] });
    const middle = { x, y: floor + TWO_SHADOWS_STAND_HEIGHT + DISC_HEIGHT + TWO_SHADOWS_SIZE / 2, z };

    const turntable = (
        <group x={x} y={floor + TWO_SHADOWS_STAND_HEIGHT} z={z} rotationY={() => TOWARD_LAMP + turn()}>
            <mesh geometry={disc} material={steel} y={DISC_HEIGHT / 2} />
            <mesh geometry={block} material={wood} y={DISC_HEIGHT} />
        </group>
    );
    let light: SpotLight | undefined;
    // Nothing else in the lamp's light ever moves, and drawing its shadow every frame is slow
    const drawShadowWhenBlockTurns = createReaction({ watch: turn, react: () => light?.refreshShadows() });
    const drawShadowWhenLampComesOn = createReaction({ watch: isLit, react: () => light?.refreshShadows() });
    const turning = listenToTurning({ target: turntable, radius: TWO_SHADOWS_SIZE / 2, onHeldChanged, onTurned });

    return (
        <group
            owns={[block, wood, disc, steel, barrel, lens, arm, plate, black, glow]}
            onRefresh={() => {
                turning.setEnabled(isUsable());
                drawShadowWhenBlockTurns();
                drawShadowWhenLampComesOn();
            }}
        >
            <group visible={isShown}>
                {turntable}
                <mesh geometry={plate} material={black} castShadow={false} x={lamp.wallX + 0.01} y={lamp.y} z={lamp.z} />
                <mesh geometry={arm} material={black} castShadow={false} x={(lamp.wallX + lamp.x) / 2} y={lamp.y} z={lamp.z} />
                <group x={lamp.x} y={lamp.y} z={lamp.z} lookAt={middle}>
                    <mesh geometry={barrel} material={black} castShadow={false} rotationX={Math.PI / 2} />
                    <mesh geometry={lens} material={glow} castShadow={false} z={BARREL_LENGTH / 2} rotationX={Math.PI / 2} />
                </group>
            </group>
            {/* It shines from the lamp itself, but PixiJS 3D leaves out of its shadow whatever is within a metre of it */}
            <spotLight
                ref={(each) => { light = each; }}
                color={0xfff1dc}
                intensity={LAMP_INTENSITY}
                range={9}
                coneAngle={17}
                penumbra={0.35}
                castShadow={true}
                shadow={LAMP_SHADOW}
                x={lamp.x}
                y={lamp.y}
                z={lamp.z}
                lookAt={middle}
                visible={isLit}
            />
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The turn at which the block's rabbit side is square on to the lamp. */
const TOWARD_LAMP = Math.atan2(TWO_SHADOWS_SPOT.x - TWO_SHADOWS_LAMP.x, TWO_SHADOWS_SPOT.z - TWO_SHADOWS_LAMP.z);
const DISC_RADIUS = TWO_SHADOWS_STAND_RADIUS - 0.02;
const DISC_HEIGHT = 0.03;
const BARREL_LENGTH = 0.2;
const LAMP_INTENSITY = 45;
/** The block's layers are thin, and a shadow drawn further in than this would lose the thinnest parts of it. */
const LAMP_SHADOW = { normalBias: 0.01, update: 'manual' } as const;
