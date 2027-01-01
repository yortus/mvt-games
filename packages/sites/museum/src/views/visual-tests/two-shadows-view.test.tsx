/** @jsxImportSource @mvtjs/pixi-3d */

import { Material3D, PlaneGeometry } from '@pixi/3d';
import type { Container } from 'pixi.js';
import { expect, it } from 'vitest';
import { pixiTest } from 'v-snap/pixi';
import { destroyAndFindLeaks, Scene3DView } from '@mvtjs/pixi-3d';
import { EYE_HEIGHT, TWO_SHADOWS_LAMP, TWO_SHADOWS_SPOT, TWO_SHADOWS_STAND_HEIGHT } from '../../data';
import { TwoShadowsView } from '../two-shadows-view';

// Its shadow on the wall behind it, from beside the lamp
pixiTest('with a rabbit for its shadow', () => createBlockAt(0));
pixiTest('with a duck for its shadow, a quarter of a turn on', () => createBlockAt(Math.PI / 2));

it('frees every resource that it made when it is destroyed', () => {
    expect(destroyAndFindLeaks(createBlockAt(0))).toEqual([]);
});

function createBlockAt(turn: number): Container {
    const { x, z, floor } = TWO_SHADOWS_SPOT;
    const wall = new PlaneGeometry({ width: 4, height: 3 });
    const paint = new Material3D({ baseColor: 0x56705f, roughness: 0.95 });
    return Scene3DView({
        scene: (
            <group owns={[wall, paint]}>
                <camera x={TWO_SHADOWS_LAMP.x + 0.6} y={floor + EYE_HEIGHT} z={z - 1.6} lookAt={{ x, y: floor + TWO_SHADOWS_STAND_HEIGHT + 0.4, z: z - 0.25 }} fov={34} />
                <mesh geometry={wall} material={paint} x={x + 0.95} y={floor + 1.5} z={z} rotationY={-Math.PI / 2} />
                <TwoShadowsView
                    turn={() => turn}
                    isUsable={() => false}
                    isShown={() => true}
                    isLit={() => true}
                    onHeldChanged={() => {}}
                    onTurned={() => {}}
                />
            </group>
        ),
        width: 280,
        height: 200,
        background: 0xd8d6d0,
        environment: { skyColor: 0xd6dbe1, groundColor: 0xb8afa3, intensity: 1 },
        toneMapping: 'aces',
        shadowQuality: 'medium',
    });
}
