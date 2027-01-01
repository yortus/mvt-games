/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, IcosahedronGeometry, Material3D } from '@pixi/3d';
import { createLawnGeometry } from './lawn-geometry';

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The garden outside the museum's windows: a lawn, and trees with round crowns. */
export function GardenView(): Container3D {
    const grass = new Material3D({ baseColor: 0x9fb78a, roughness: 1 });
    const lawn = createLawnGeometry();
    const leaves = LEAF_COLORS.map((baseColor) => new Material3D({ baseColor, roughness: 1 }));
    const crown = new IcosahedronGeometry({ radius: 1, detail: 3 });
    return (
        <group owns={[grass, lawn, ...leaves, crown]}>
            {/* Just below the ground floor, so the building stands on it */}
            <mesh geometry={lawn} material={grass} castShadow={false} receiveShadow={false} y={-0.012} />
            {TREES.map(([x, z, size], i) => (
                <mesh geometry={crown} material={leaves[i % leaves.length]} castShadow={false} receiveShadow={false} x={x} y={size * 0.8} z={z} scale={size} />
            ))}
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LEAF_COLORS: readonly number[] = [0x6f9168, 0x7d9c6c, 0x648a66];
/** The trees, by x, z and size. They stand clear of the sun's way in, which is from the north. */
const TREES: readonly (readonly [number, number, number])[] = [
    // North, seen through the tall window and the corridor
    [-26, -44, 5], [-15, -52, 6.5], [-7, -46, 4.6], [2, -55, 6], [9, -47, 5.2], [18, -52, 6.8], [27, -45, 5], [-36, -50, 7], [38, -54, 7], [-48, -38, 6],
    // West, seen from the end of the corridor
    [-46, -16, 5.5], [-42, -2, 4.6], [-50, 8, 6.4], [-41, 18, 5], [-48, 30, 6],
    // South, on both sides of the path
    [-9, 34, 4], [10, 36, 4.4], [-18, 42, 5.6], [20, 44, 5.8], [-10, 52, 5], [11, 55, 5.4],
];
