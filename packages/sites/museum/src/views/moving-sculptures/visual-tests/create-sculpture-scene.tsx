/** @jsxImportSource @mvtjs/pixi-3d */

import type { Container } from 'pixi.js';
import type { Container3D } from '@pixi/3d';
import { Scene3DView, updateView } from '@mvtjs/pixi-3d';

/** Draws a sculpture on its own, `ms` into its movement, from `distance` away and a little above `middleY`. */
export function createSculptureScene(sculpture: Container3D, ms: number, middleY: number, distance: number): Container {
    updateView(sculpture, ms);
    return Scene3DView({
        scene: (
            <group>
                <camera x={0.35 * distance} y={middleY + 0.2 * distance} z={0.92 * distance} lookAt={{ x: 0, y: middleY, z: 0 }} fov={32} />
                <directionalLight color={0xfff0d6} intensity={3} x={4} y={8} z={5} lookAt={{ x: 0, y: 0, z: 0 }} />
                <directionalLight color={0xe4eeff} intensity={1.2} x={-6} y={3} z={2} lookAt={{ x: 0, y: 0, z: 0 }} />
                {sculpture}
            </group>
        ),
        width: 220,
        height: 220,
        background: 0xd8d6d0,
    });
}
