/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, Material3D } from '@pixi/3d';
import { setRefresh, setUpdate } from '@mvtjs/pixi-3d';
import { createMovingGrid } from './moving-grid';
import { createShapeCycle } from './shape-cycle';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MeltingShapeViewBindings {
    readonly x: number;
    /** The height of its foot. */
    readonly y: number;
    readonly z: number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A smooth solid shape that melts from one form into another: a pebble, a star fruit, a cushion, a twisted column, an urn and a sea urchin. */
export function MeltingShapeView({ x, y, z, isShown }: MeltingShapeViewBindings): Container3D {
    const grid = createMovingGrid({ columns: COLUMNS, rows: ROWS, isLoop: true, findColour });
    const glaze = new Material3D({ baseColor: 0xffffff, roughness: 0.22, vertexColors: true });
    const cycle = createShapeCycle({ count: FORMS.length, holdMs: 3000, changeMs: 6500, startMs: 9500 });
    let turn = 0;
    // The place in the cycle that the surface was last worked out for. It takes a while, and holds still between changes
    let drawnFrom = -1;
    let drawnShare = -1;
    const view = (
        <group x={x} y={y + HALF_HEIGHT} z={z} rotationY={() => turn} visible={isShown} owns={[grid.geometry, glaze]}>
            <mesh geometry={grid.geometry} material={glaze} castShadow={false} />
        </group>
    );
    setUpdate(view, (deltaMs) => {
        if (!isShown()) return;
        cycle.update(deltaMs);
        turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
    });
    setRefresh(view, () => {
        if (!isShown()) return;
        const from = FORMS[cycle.from];
        const to = FORMS[cycle.to];
        const { share } = cycle;
        if (cycle.from === drawnFrom && share === drawnShare) return;
        drawnFrom = cycle.from;
        drawnShare = share;
        const { positions } = grid;
        for (let row = 0; row < ROWS; row++) {
            const up = row / (ROWS - 1);
            const height = -Math.cos(up * Math.PI);
            // How far out it is there, how much its ribs stand out, and how far round they've turned
            const out = from.findOut(height) * (1 - share) + to.findOut(height) * share;
            const ribs = Math.sin(up * Math.PI);
            const twist = (from.twist * (1 - share) + to.twist * share) * height;
            for (let column = 0; column < COLUMNS; column++) {
                // Turned so that a row runs anticlockwise from above, and its outside faces out
                const angle = (-column / (COLUMNS - 1)) * 2 * Math.PI;
                const rib = 1 + ribs * (from.ribDepth * Math.cos(from.ribCount * (angle + twist)) * (1 - share) + to.ribDepth * Math.cos(to.ribCount * (angle + twist)) * share);
                const at = (row * COLUMNS + column) * 3;
                positions[at] = RADIUS * out * rib * Math.cos(angle);
                positions[at + 1] = HALF_HEIGHT * height;
                positions[at + 2] = RADIUS * out * rib * Math.sin(angle);
            }
        }
        grid.finish();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** One of its forms. Heights run from -1 at its foot to 1 at its top. */
interface Form {
    /** Returns how far out it reaches at a height, where 1 is as far as a ball would at its middle. */
    readonly findOut: (height: number) => number;
    readonly ribCount: number;
    /** How far its ribs stand out, as a share of its width. */
    readonly ribDepth: number;
    /** How far they turn on the way up, in radians for each unit of height. */
    readonly twist: number;
}

const COLUMNS = 97;
const ROWS = 49;
const RADIUS = 0.42;
const HALF_HEIGHT = 0.6;
const TURN_MS = 50_000;

const FORMS: readonly Form[] = [
    { findOut: (height) => bulge(height, 2), ribCount: 2, ribDepth: 0.06, twist: 0 },
    { findOut: (height) => bulge(height, 2), ribCount: 5, ribDepth: 0.36, twist: 0 },
    { findOut: (height) => 0.92 * bulge(height, 5), ribCount: 4, ribDepth: 0.12, twist: 0 },
    { findOut: (height) => 0.72 * bulge(height, 8), ribCount: 3, ribDepth: 0.26, twist: 1.5 },
    { findOut: (height) => bulge(height, 3) * (0.72 + 0.3 * Math.sin(2.6 * height + 0.4)), ribCount: 12, ribDepth: 0.05, twist: 0.7 },
    { findOut: (height) => bulge(height, 2.4), ribCount: 9, ribDepth: 0.16, twist: 0.35 },
];

/** Returns how far out a rounded shape is at a height. At a power of 2 it's a ball, and the higher the power, the more like a drum. */
function bulge(height: number, power: number): number {
    return Math.max(0, 1 - Math.abs(height) ** power) ** (1 / power);
}

/** Deep red at the foot, through coral, to pale gold at the top. */
function findColour(_across: number, up: number): readonly [number, number, number] {
    const low = Math.min(1, up * 2);
    const high = Math.max(0, up * 2 - 1);
    return [0.32 + 0.48 * low + 0.02 * high, 0.015 + 0.13 * low + 0.36 * high, 0.05 + 0.03 * low + 0.12 * high];
}
