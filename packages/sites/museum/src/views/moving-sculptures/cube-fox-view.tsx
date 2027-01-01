/** @jsxImportSource @mvtjs/pixi-3d */

import { BatchedMesh3D, type Container3D, CubeGeometry, Material3D, RenderPassBit, type ShaderBit } from '@pixi/3d';
import { setRefresh, setUpdate } from '@mvtjs/pixi-3d';
import { writePlaceMatrix } from './bar-matrix';
import { createCubeFoxes } from './create-cube-foxes';
import { createShapeCycle } from './shape-cycle';
import { listSplitCubes, type SplitCube } from './list-split-cubes';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CubeFoxViewBindings {
    readonly x: number;
    /** The height that it sits at. */
    readonly y: number;
    readonly z: number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A fox made of a few large cubes. Each of them comes apart into eight, and
 * the ones that lie outside the fox shrink away. It happens again until there
 * are thousands, and then it all goes back.
 */
export function CubeFoxView({ x, y, z, isShown }: CubeFoxViewBindings): Container3D {
    const foxes = createCubeFoxes({ sizeCount: SIZE_COUNT });
    // How each size comes apart into the next
    const splits = listSplitCubes({ foxes, fill: FILL });
    const cube = new CubeGeometry({ width: 1, height: 1, depth: 1 });
    const paint = new Material3D({ baseColor: 0xffffff, roughness: 0.55, extraBits: [TINT_BIT] });
    const batch = new BatchedMesh3D({
        size: Math.max(...splits.map((cubes) => cubes.length)),
        instanceData: { tint: { value: [1, 1, 1, 1], type: 'vec4<f32>' } },
    });
    for (let i = 0; i < batch.size; i++) {
        batch.setGeometryAt(i, cube);
        batch.setMaterialAt(i, paint);
        batch.setPassesAt(i, RenderPassBit.OPAQUE);
    }

    // Presentation state
    const cycle = createShapeCycle({ count: ORDER.length, holdMs: HOLD_MS, changeMs: CHANGE_MS, startMs: START_STEP * (HOLD_MS + CHANGE_MS) });
    let turn = 0;
    let drawnSplit = -1;
    let drawnShare = -1;
    const view = <group x={x} y={y} z={z} rotationY={() => turn} visible={isShown} owns={[cube, paint]}>{batch}</group>;
    setUpdate(view, (deltaMs) => {
        if (!isShown()) return;
        cycle.update(deltaMs);
        turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
    });
    setRefresh(view, () => {
        if (!isShown()) return;
        const from = ORDER[cycle.from];
        const to = ORDER[cycle.to];
        const split = Math.min(from, to);
        const share = to > from ? cycle.share : 1 - cycle.share;
        if (split === drawnSplit && share === drawnShare) return;
        drawnSplit = split;
        drawnShare = share;
        drawSplit(splits[split], foxes[split + 1].side, share);
    });
    return view;

    /** Draws the cubes part of the way from being together, at 0, to being apart, at 1. */
    function drawSplit(cubes: readonly SplitCube[], side: number, share: number): void {
        const { data, stride, offset } = batch.matrices;
        const tints = batch.instanceData;
        for (let i = 0; i < batch.size; i++) {
            const at = offset + i * stride;
            if (i >= cubes.length) {
                data.fill(0, at, at + 16);
                continue;
            }
            const { together, apart, from, to, start, firstStart, whole, isBefore, isAfter } = cubes[i];
            // Some start sooner than others, from the ground up
            const own = smooth((share - start * LATEST_START) / (1 - LATEST_START));
            if (isBefore && share < firstStart * LATEST_START + STILL_WHOLE) {
                // One cube stands in for all eight, since fine lines would show where eight meet
                if (whole === undefined) data.fill(0, at, at + 16);
                else writePlaceMatrix(data, at, 2 * side * FILL, whole[0], whole[1], whole[2]);
            }
            else {
                const size = side * FILL * (isBefore ? 1 : own) * (isAfter ? 1 : 1 - own);
                writePlaceMatrix(data, at, size, blend(together[0], apart[0], own), blend(together[1], apart[1], own), blend(together[2], apart[2], own));
            }
            const tint = tints.offset + tints.fields.tint + i * tints.stride;
            for (let part = 0; part < 3; part++) tints.data[tint + part] = blend(from[part], to[part], own);
        }
        batch.matrices.update();
        tints.update();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SIZE_COUNT = 5;
/** Which size it's in at each step, 0 for the largest cubes. It goes to the smallest and back. */
const ORDER = [0, 1, 2, 3, 4, 3, 2, 1] as const;
const HOLD_MS = 3500;
const CHANGE_MS = 4200;
/** It starts in cubes small enough for a visitor to see that it's a fox, just before the smallest. */
const START_STEP = 3;
const TURN_MS = 52_000;
/** How much of its place a cube fills, which leaves a thin line between it and the next. */
const FILL = 0.94;
/** How much of a change has gone by before the last of the cubes starts to move. */
const LATEST_START = 0.45;
/** How much more of it goes by before a larger cube is drawn in parts, which have hardly moved by then. */
const STILL_WHOLE = 0.02;

/** Gives each cube a colour of its own. */
const TINT_BIT: ShaderBit = {
    name: 'museum-cube-tint',
    bindings: { instance: { tint: 'vec4<f32>' } },
    gpu: { fragment: { material: 'albedo *= instance.tint.rgb;' } },
    gl: { fragment: { material: 'albedo *= instance.tint.rgb;' } },
};

function blend(from: number, to: number, share: number): number {
    return from + (to - from) * share;
}

function smooth(share: number): number {
    const part = Math.max(0, Math.min(1, share));
    return part * part * (3 - 2 * part);
}
