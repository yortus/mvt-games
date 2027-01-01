/** @jsxImportSource @mvtjs/pixi-3d */

import type { Container } from 'pixi.js';
import { expect, it } from 'vitest';
import { pixiTest } from 'v-snap/pixi';
import { advanceTime, destroyAndFindLeaks, Scene3DView } from '@mvtjs/pixi-3d';
import { EYE_HEIGHT, WAVE_MACHINE_SPOT, WAVE_MACHINE_STAND_HEIGHT } from '../../data';
import { createWaveMachineModel, type WaveMachineModel } from '../../models';
import { WaveMachineView } from '../wave-machine-view';

pixiTest('a wave part of the way along the rods', async () => {
    const model = createWaveMachineModel();
    await advanceTime(1900, model);
    return createRow(model);
});

it('frees every resource that it made when it is destroyed', () => {
    expect(destroyAndFindLeaks(createRow(createWaveMachineModel()))).toEqual([]);
});

function createRow({ angles, hold, tipBy, letGo }: WaveMachineModel): Container {
    const { x, z, floor } = WAVE_MACHINE_SPOT;
    return Scene3DView({
        scene: (
            <group>
                <camera x={x + 0.9} y={floor + EYE_HEIGHT} z={z + 2.6} lookAt={{ x, y: floor + WAVE_MACHINE_STAND_HEIGHT + 0.35, z }} fov={50} />
                <directionalLight color={0xffffff} intensity={2} x={3} y={5} z={6} lookAt={{ x: 0, y: 0, z: 0 }} />
                <WaveMachineView angles={angles} isUsable={() => true} isShown={() => true} onRodHeld={hold} onTipped={tipBy} onLetGo={letGo} />
            </group>
        ),
        width: 420,
        height: 220,
        background: 0x2f5560,
        environment: { skyColor: 0xd6dbe1, groundColor: 0xb8afa3, intensity: 1 },
        toneMapping: 'aces',
    });
}
