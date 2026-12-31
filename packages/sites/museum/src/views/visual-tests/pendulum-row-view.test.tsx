/** @jsxImportSource @mvtjs/pixi-3d */

import type { Container } from 'pixi.js';
import { expect, it } from 'vitest';
import { pixiTest } from 'v-snap/pixi';
import { advanceTime, destroyAndFindLeaks, Scene3DView } from '@mvtjs/pixi-3d';
import { EYE_HEIGHT, PENDULUM_ROW_SPOT } from '../../data';
import { createPendulumRowModel } from '../../models';
import { PendulumRowView } from '../pendulum-row-view';

pixiTest('swinging in a wave, a few seconds after they were let go', async () => {
    const model = createPendulumRowModel();
    await advanceTime(8000, model);
    return createRow(model.angles);
});

it('frees every resource that it made when it is destroyed', () => {
    expect(destroyAndFindLeaks(createRow(createPendulumRowModel().angles))).toEqual([]);
});

function createRow(angles: readonly number[]): Container {
    const { x, z, floor } = PENDULUM_ROW_SPOT;
    return Scene3DView({
        scene: (
            <group>
                <camera x={x + 1.6} y={floor + EYE_HEIGHT} z={z + 3} lookAt={{ x, y: floor + 1.4, z }} fov={50} />
                <directionalLight color={0xffffff} intensity={2} x={3} y={5} z={6} lookAt={{ x: 0, y: 0, z: 0 }} />
                <PendulumRowView angles={angles} isUsable={() => true} isShown={() => true} onPressed={() => {}} />
            </group>
        ),
        width: 320,
        height: 220,
        background: 0x2f5560,
        environment: { skyColor: 0xd6dbe1, groundColor: 0xb8afa3, intensity: 1 },
        toneMapping: 'aces',
    });
}
