/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CubeGeometry, type Geometry3D, Material3D, type Pointer3DEvent, SphereGeometry } from '@pixi/3d';
import { PENDULUM_GAP, PENDULUM_ROW_HEIGHTS, PENDULUM_ROW_SPOT } from '../data';
import { findPendulumLength, SWINGS_PER_ROUND } from '../models';
import { createMeshParts, type MeshColour } from './mesh-parts';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PendulumRowViewBindings {
    /** How far each pendulum is from hanging straight down, in radians, from the longest. */
    readonly angles: readonly number[];
    /** Whether the visitor is close enough to start them again. */
    readonly isUsable: () => boolean;
    readonly isShown: () => boolean;
    /** The visitor pressed the pendulums. */
    readonly onPressed: () => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A row of ten brass balls on wires, each on a shorter wire than the one to
 * its left. They swing toward the visitor and away. Under each one, at the
 * bottom of its swing, is a steel bar on a post, which it brushes.
 */
export function PendulumRowView({ angles, isUsable, isShown, onPressed }: PendulumRowViewBindings): Container3D {
    const frame = createFrame();
    const wires = SWINGS_PER_ROUND.map((swings) => createWire(findPendulumLength(swings)));
    const ball = new SphereGeometry({ radius: BALL_RADIUS, widthSegments: 28, heightSegments: 18 });
    const metal = new Material3D({ baseColor: 0xffffff, roughness: 0.34, metallic: 0.4, vertexColors: true });
    const brass = new Material3D({ baseColor: 0xd9a441, roughness: 0.3, metallic: 0.5 });
    // Nothing shows of it. It's there so that a press between two wires counts too
    const front = new CubeGeometry({ width: ROW_WIDTH + PENDULUM_GAP, height: RAIL_HEIGHT - STAND_HEIGHT, depth: 0.02 });
    const nothing = new Material3D({ baseColor: 0xffffff, alpha: 0, alphaMode: 'blend' });
    const { x, z, floor } = PENDULUM_ROW_SPOT;
    return (
        <group x={x} y={floor} z={z} visible={isShown} owns={[frame, ...wires, ball, metal, brass, front, nothing]}>
            <mesh geometry={frame} material={metal} castShadow={false} />
            {wires.map((wire, i) => (
                // A wire turns round the rail, which runs along x
                <group x={findX(i)} y={RAIL_HEIGHT} rotationX={() => -angles[i]}>
                    <mesh geometry={wire} material={metal} castShadow={false} />
                    <mesh geometry={ball} material={brass} castShadow={false} y={-findPendulumLength(SWINGS_PER_ROUND[i])} />
                </group>
            ))}
            <mesh
                geometry={front}
                material={nothing}
                castShadow={false}
                y={(RAIL_HEIGHT + STAND_HEIGHT) / 2}
                z={FRONT_Z}
                visible={isUsable}
                eventMode="static"
                cursor="pointer"
                onPointerDown={press}
            />
        </group>
    );

    /** Only the primary button starts them, so a drag with another one still looks round. */
    function press(e: Pointer3DEvent): void {
        if (e.button !== 0) return;
        e.stopPropagation();
        onPressed();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COUNT = SWINGS_PER_ROUND.length;
const ROW_WIDTH = (COUNT - 1) * PENDULUM_GAP;
const STAND_HEIGHT = PENDULUM_ROW_HEIGHTS.stand;
/** How high the rail is that they hang from. */
const RAIL_HEIGHT = PENDULUM_ROW_HEIGHTS.ceiling - 0.12;
const BALL_RADIUS = 0.062;
/** Just past the balls' furthest swing toward the visitor. */
const FRONT_Z = 0.56;
const STEEL: MeshColour = [0.62, 0.65, 0.70];
const DARK_STEEL: MeshColour = [0.16, 0.17, 0.19];
const WIRE: MeshColour = [0.70, 0.71, 0.74];

function findX(index: number): number {
    return (index - (COUNT - 1) / 2) * PENDULUM_GAP;
}

/** Builds what doesn't move: the rail, the two hangers that hold it, and each pendulum's bar on its post. */
function createFrame(): Geometry3D {
    const { addBox, createGeometry } = createMeshParts();
    addBox([0, RAIL_HEIGHT, 0], [ROW_WIDTH + 0.3, 0.036, 0.036], DARK_STEEL);
    for (const side of [-1, 1]) addBox([side * (ROW_WIDTH / 2 + 0.06), RAIL_HEIGHT + 0.06, 0], [0.024, 0.12, 0.024], DARK_STEEL);
    SWINGS_PER_ROUND.forEach((swings, i) => {
        const barTop = RAIL_HEIGHT - findPendulumLength(swings) - BALL_RADIUS;
        const x = findX(i);
        addBox([x, barTop - 0.006, 0], [PENDULUM_GAP * 0.72, 0.012, 0.05], STEEL);
        addBox([x, (STAND_HEIGHT + barTop - 0.012) / 2, 0], [0.016, barTop - 0.012 - STAND_HEIGHT, 0.016], DARK_STEEL);
    });
    return createGeometry();
}

/** Builds a wire that hangs from the rail. */
function createWire(length: number): Geometry3D {
    const { addBox, createGeometry } = createMeshParts();
    addBox([0, -length / 2, 0], [0.005, length, 0.005], WIRE);
    return createGeometry();
}
