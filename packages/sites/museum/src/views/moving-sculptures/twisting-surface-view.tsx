/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CylinderGeometry, Material3D } from '@pixi/3d';
import { setRefresh, setUpdate } from '@mvtjs/pixi-3d';
import { createMovingGrid } from './moving-grid';
import { createShapeCycle } from './shape-cycle';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TwistingSurfaceViewBindings {
    readonly x: number;
    /** The height of its foot. */
    readonly y: number;
    readonly z: number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A spiral ramp that winds itself into a waisted tube, and then unwinds the
 * other way. Mathematicians call the two a helicoid and a catenoid. Every
 * shape on the way from one to the other is a surface like a soap film, and
 * no part of it ever stretches.
 */
export function TwistingSurfaceView({ x, y, z, isShown }: TwistingSurfaceViewBindings): Container3D {
    const grid = createMovingGrid({ columns: COLUMNS, rows: ROWS, findColour });
    const enamel = new Material3D({ baseColor: 0xffffff, roughness: 0.3, vertexColors: true, doubleSided: true });
    // A slim rod up the middle holds it up
    const rod = new CylinderGeometry({ radiusTop: 0.008, radiusBottom: 0.008, height: 2 * MIDDLE, radialSegments: 8 });
    const steel = new Material3D({ baseColor: 0x8a8f94, roughness: 0.4 });
    const cycle = createShapeCycle({ count: ANGLES.length, holdMs: 2500, changeMs: 8000 });
    let turn = 0;
    // The angle that the surface was last worked out for. It takes a while, and holds still between changes
    let drawnAngle = -1;
    const view = (
        <group x={x} y={y + MIDDLE} z={z} rotationY={() => turn} visible={isShown} owns={[grid.geometry, enamel, rod, steel]}>
            <mesh geometry={rod} material={steel} castShadow={false} />
            <mesh geometry={grid.geometry} material={enamel} castShadow={false} />
        </group>
    );
    setUpdate(view, (deltaMs) => {
        if (!isShown()) return;
        cycle.update(deltaMs);
        turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
    });
    setRefresh(view, () => {
        if (!isShown()) return;
        // The last change, back to the first shape, goes on round rather than back
        const from = ANGLES[cycle.from];
        const angle = from + (Math.PI / 2) * cycle.share;
        if (angle === drawnAngle) return;
        drawnAngle = angle;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const { positions } = grid;
        for (let row = 0; row < ROWS; row++) {
            const v = (row / (ROWS - 1) - 0.5) * 2 * HALF_V;
            const sinhV = Math.sinh(v) * cos;
            const coshV = Math.cosh(v) * sin;
            for (let column = 0; column < COLUMNS; column++) {
                const u = (column / (COLUMNS - 1) - 0.5) * 2 * Math.PI;
                const at = (row * COLUMNS + column) * 3;
                positions[at] = SCALE * (sinhV * Math.sin(u) + coshV * Math.cos(u));
                positions[at + 1] = SCALE * (u * cos + v * sin);
                positions[at + 2] = SCALE * (sinhV * Math.cos(u) - coshV * Math.sin(u));
            }
        }
        grid.finish();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 97;
const ROWS = 21;
const TURN_MS = 40_000;
/** How far it reaches each side of its axis, before it's scaled, and its scale. */
const HALF_V = 1.25;
const SCALE = 0.2;
/** Half as tall as it ever is, and a little more. */
const MIDDLE = Math.PI * SCALE + 0.06;
/** The spiral, the tube, the spiral that winds the other way, and the tube turned inside out. */
const ANGLES: readonly number[] = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];

/** Bands along its length, in cobalt and white, with a gold edge. */
function findColour(across: number, up: number): readonly [number, number, number] {
    if (up < 0.06 || up > 0.94) return [0.8, 0.42, 0.08];
    return Math.floor(across * 16) % 2 === 0 ? [0.03, 0.1, 0.42] : [0.84, 0.82, 0.76];
}
