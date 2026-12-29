/** @jsxImportSource @mvtjs/pixi-3d */

import type { Container } from 'pixi.js';
import { canvasTest } from 'v-snap';
import { Scene3DView } from '@mvtjs/pixi-3d';
import { EYE_HEIGHT, type FloorSpot, IMPOSSIBLE_TRIANGLE_SPOT, IMPOSSIBLE_TRIANGLE_VIEWPOINT, LOWER_FLOOR, PLINTH_HEIGHT } from '../../data';
import { ImpossibleTriangleView } from '../impossible-triangle-view';

// The ends of the first beam and the last seem to meet, with no gap or step where they do
canvasTest('from the footprints on the floor', () => createTriangleSeenFrom(IMPOSSIBLE_TRIANGLE_VIEWPOINT));
canvasTest('from one side', () => createTriangleSeenFrom({ x: IMPOSSIBLE_TRIANGLE_SPOT.x - 4.6, z: IMPOSSIBLE_TRIANGLE_SPOT.z }));

function createTriangleSeenFrom({ x, z }: Pick<FloorSpot, 'x' | 'z'>): Container {
    const middle = { x: IMPOSSIBLE_TRIANGLE_SPOT.x, y: IMPOSSIBLE_TRIANGLE_SPOT.floor + PLINTH_HEIGHT + 0.4, z: IMPOSSIBLE_TRIANGLE_SPOT.z };
    return Scene3DView({
        scene: (
            <group>
                <camera x={x} y={LOWER_FLOOR + EYE_HEIGHT} z={z} lookAt={middle} fov={18} />
                <ImpossibleTriangleView isShown={() => true} />
            </group>
        ),
        width: 240,
        height: 200,
        background: 0xd8d6d0,
    });
}
