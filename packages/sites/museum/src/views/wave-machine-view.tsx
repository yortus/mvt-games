/** @jsxImportSource @mvtjs/pixi-3d */

import { BatchedMesh3D, type Container3D, CubeGeometry, CylinderGeometry, type Geometry3D, Material3D, RenderPassBit, SphereGeometry } from '@pixi/3d';
import { setRefresh } from '@mvtjs/pixi-3d';
import { ROD_GAP, WAVE_MACHINE_SPOT, WAVE_MACHINE_STAND_HEIGHT } from '../data';
import { ROD_COUNT } from '../models';
import { listenToTipping } from './listen-to-tipping';
import { createMeshParts, type MeshColour } from './mesh-parts';
import { writeBarMatrix, writePlaceMatrix } from './moving-sculptures';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface WaveMachineViewBindings {
    /** How far each rod has tipped, in radians, with the end toward the visitor up for more than 0. */
    readonly angles: Readonly<Float64Array>;
    /** Whether the visitor is close enough to tip one. */
    readonly isUsable: () => boolean;
    readonly isShown: () => boolean;
    /** The visitor took hold of a rod, by its place in the row. */
    readonly onRodHeld: (rod: number) => void;
    /** The visitor tipped it by `radians`. */
    readonly onTipped: (radians: number) => void;
    readonly onLetGo: () => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A row of brass rods, side by side, with a wire through their middles. The
 * wire hangs from a post at the free end, on the left, and a clamp on the
 * post at the other end holds it still.
 */
export function WaveMachineView({ angles, isUsable, isShown, onRodHeld, onTipped, onLetGo }: WaveMachineViewBindings): Container3D {
    const rod = new CylinderGeometry({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 10 });
    const ball = new SphereGeometry({ radius: 1, widthSegments: 14, heightSegments: 10 });
    const brass = new Material3D({ baseColor: 0xd9a441, roughness: 0.3, metallic: 0.5 });
    const frame = createFrame();
    const metal = new Material3D({ baseColor: 0xffffff, roughness: 0.34, metallic: 0.4, vertexColors: true });
    // The rods, and then the balls on their near and their far ends
    const batch = new BatchedMesh3D({ size: ROD_COUNT * 3 });
    for (let i = 0; i < ROD_COUNT * 3; i++) {
        batch.setGeometryAt(i, i < ROD_COUNT ? rod : ball);
        batch.setMaterialAt(i, brass);
        batch.setPassesAt(i, RenderPassBit.OPAQUE);
    }
    // Nothing shows of it. It's there so that a press between two rods counts too
    const front = new CubeGeometry({ width: ROW_LENGTH + 0.1, height: 0.5, depth: 2 * ROD_REACH + 0.06 });
    const nothing = new Material3D({ baseColor: 0xffffff, alpha: 0, alphaMode: 'blend' });
    const { x, z, floor } = WAVE_MACHINE_SPOT;
    const handle = <mesh geometry={front} material={nothing} castShadow={false} visible={isUsable} eventMode="static" cursor="pointer" />;
    listenToTipping({ target: handle, reach: ROD_REACH, onHeld: (along) => onRodHeld(findRod(along)), onTipped, onLetGo });
    const view = (
        <group x={x} y={floor + WAVE_MACHINE_STAND_HEIGHT + WIRE_HEIGHT} z={z} visible={isShown} owns={[rod, ball, brass, frame, metal, front, nothing]}>
            {batch}
            <mesh geometry={frame} material={metal} castShadow={false} />
            {handle}
        </group>
    );
    setRefresh(view, () => {
        if (!isShown()) return;
        const { data, stride, offset } = batch.matrices;
        for (let i = 0; i < ROD_COUNT; i++) {
            const alongX = findX(i);
            const up = Math.sin(angles[i]) * ROD_REACH;
            const out = Math.cos(angles[i]) * ROD_REACH;
            writeBarMatrix(data, offset + i * stride, ROD_RADIUS, alongX, -up, -out, alongX, up, out);
            writePlaceMatrix(data, offset + (ROD_COUNT + i) * stride, BALL_RADIUS, alongX, up, out);
            writePlaceMatrix(data, offset + (2 * ROD_COUNT + i) * stride, BALL_RADIUS, alongX, -up, -out);
        }
        batch.matrices.update();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const ROW_LENGTH = (ROD_COUNT - 1) * ROD_GAP;
/** How far each end of a rod is from the wire. */
const ROD_REACH = 0.31;
const ROD_RADIUS = 0.0075;
const BALL_RADIUS = 0.016;
/** How high the wire is over the stand. */
const WIRE_HEIGHT = 0.4;
const STEEL: MeshColour = [0.62, 0.65, 0.70];
const DARK_STEEL: MeshColour = [0.16, 0.17, 0.19];

function findX(rod: number): number {
    return rod * ROD_GAP - ROW_LENGTH / 2;
}

function findRod(x: number): number {
    return Math.min(ROD_COUNT - 1, Math.max(0, Math.round((x + ROW_LENGTH / 2) / ROD_GAP)));
}

/** Builds what doesn't move: the wire, the post at each end, and the clamp. */
function createFrame(): Geometry3D {
    const { addBox, createGeometry } = createMeshParts();
    const end = ROW_LENGTH / 2 + 0.09;
    addBox([0, 0, 0], [2 * end, 0.006, 0.006], STEEL);
    for (const side of [-1, 1]) {
        addBox([side * end, -WIRE_HEIGHT / 2 + 0.02, 0], [0.026, WIRE_HEIGHT + 0.04, 0.026], DARK_STEEL);
        addBox([side * end, -WIRE_HEIGHT + 0.012, 0], [0.09, 0.024, 0.3], DARK_STEEL);
    }
    addBox([end - 0.012, 0, 0], [0.06, 0.07, 0.07], STEEL);
    return createGeometry();
}
