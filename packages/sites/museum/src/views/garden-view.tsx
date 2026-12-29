/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CubeGeometry, IcosahedronGeometry, Material3D, PlaneGeometry } from '@pixi/3d';
import type { Extent } from '../data';

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The garden outside the museum's windows: a lawn, trees with round crowns,
 * the wing that holds the Night Room, with grass on its roof, and the one
 * that holds the Film gallery, which stands on pillars.
 */
export function GardenView(): Container3D {
    const lawn = new Material3D({ baseColor: 0x9fb78a, roughness: 1 });
    const lawnPlanes = listLawnParts().map(([[west, east], [north, south]]) => ({
        plane: new PlaneGeometry({ width: east - west, height: south - north }), x: (west + east) / 2, z: (north + south) / 2,
    }));
    const wall = new Material3D({ baseColor: 0xf6f3ed, roughness: 0.95 });
    const [wingWest, wingEast] = WING_X;
    const [wingNorth, wingSouth] = WING_Z;
    const [wingWidth, wingDepth] = [wingEast - wingWest, wingSouth - wingNorth];
    const wingBack = new PlaneGeometry({ width: wingWidth, height: WING_HEIGHT });
    const wingSide = new PlaneGeometry({ width: wingDepth, height: WING_HEIGHT });
    const wingTop = new PlaneGeometry({ width: wingWidth, height: wingDepth });
    const wingX = (wingWest + wingEast) / 2;
    const wingZ = (wingNorth + wingSouth) / 2;
    const roof = new PlaneGeometry({ width: wingWidth - 0.5, height: wingDepth - 0.25 });
    const leaves = LEAF_COLORS.map((baseColor) => new Material3D({ baseColor, roughness: 1 }));
    const crown = new IcosahedronGeometry({ radius: 1, detail: 3 });
    const filmWalls = FILM_WING.flatMap(({ x, y, z, faces }) => faces.map((face) => createFacePlacement(x, y, z, face)));
    const pillar = new CubeGeometry({ width: 0.36, height: FILM_WING_BOTTOM, depth: 0.36 });
    return (
        <group owns={[lawn, ...lawnPlanes.map(({ plane }) => plane), wall, wingBack, wingSide, wingTop, roof, ...filmWalls.map(({ plane }) => plane), pillar, ...leaves, crown]}>
            {/* Just below the ground floor, so the building stands on it */}
            {lawnPlanes.map(({ plane, x, z }) => (
                <mesh geometry={plane} material={lawn} castShadow={false} receiveShadow={false} x={x} y={-0.012} z={z} rotationX={-Math.PI / 2} />
            ))}
            {/* The wing has no south side, since the visitor walks into it from there */}
            <group x={wingX} y={WING_HEIGHT / 2} z={wingZ}>
                <mesh geometry={wingBack} material={wall} castShadow={false} receiveShadow={false} z={-wingDepth / 2} rotationY={Math.PI} />
                <mesh geometry={wingSide} material={wall} castShadow={false} receiveShadow={false} x={-wingWidth / 2} rotationY={-Math.PI / 2} />
                <mesh geometry={wingSide} material={wall} castShadow={false} receiveShadow={false} x={wingWidth / 2} rotationY={Math.PI / 2} />
                <mesh geometry={wingTop} material={wall} castShadow={false} receiveShadow={false} y={WING_HEIGHT / 2} rotationX={-Math.PI / 2} />
            </group>
            <mesh geometry={roof} material={lawn} castShadow={false} receiveShadow={false} x={wingX} y={WING_HEIGHT + 0.01} z={wingZ + 0.125} rotationX={-Math.PI / 2} />
            {filmWalls.map(({ plane, x, y, z, rotationX, rotationY }) => (
                <mesh geometry={plane} material={wall} castShadow={false} receiveShadow={false} x={x} y={y} z={z} rotationX={rotationX} rotationY={rotationY} />
            ))}
            {PILLARS.map(([x, z]) => <mesh geometry={pillar} material={wall} castShadow={false} receiveShadow={false} x={x} y={FILM_WING_BOTTOM / 2} z={z} />)}
            {TREES.map(([x, z, size], i) => (
                <mesh geometry={crown} material={leaves[i % leaves.length]} castShadow={false} receiveShadow={false} x={x} y={size * 0.8} z={z} scale={size} />
            ))}
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The wing in the garden, just outside its rooms' own walls, and just below the staircase's window. */
const WING_X: Extent = [-8.22, 8.82];
const WING_Z: Extent = [-23.72, -10.29];
const WING_HEIGHT = 3.22;
/**
 * The Film gallery's wing, in parts, with only the faces that no other part covers: its corridor, up to the gallery and beside it, the rest of the
 * corridor's south side, past the atrium's own wall, the gallery, and the top of the gallery's south side, over the corridor's roof.
 */
const FILM_WING_BOTTOM = 4.68;
const FILM_WING: readonly WingPart[] = [
    { x: [4.98, 9.68], y: [FILM_WING_BOTTOM, 8.22], z: [-13.62, -10.29], faces: ['west', 'north', 'top', 'bottom'] },
    { x: [9.68, 20.32], y: [FILM_WING_BOTTOM, 8.22], z: [-13.62, -10.29], faces: ['east', 'top', 'bottom'] },
    { x: [8.3, 20.32], y: [FILM_WING_BOTTOM, 8.22], z: [-10.29, -9.98], faces: ['south', 'east', 'top', 'bottom'] },
    { x: [9.68, 20.32], y: [FILM_WING_BOTTOM, 9.62], z: [-28.42, -13.62], faces: ['west', 'north', 'east', 'top', 'bottom'] },
    { x: [9.68, 20.32], y: [8.22, 9.62], z: [-13.62, -13.28], faces: ['west', 'south', 'east', 'top'] },
];
const PILLARS: readonly (readonly [x: number, z: number])[] = [[10.4, -27.6], [19.6, -27.6], [10.4, -20], [19.6, -20], [10.4, -10.8], [19.6, -10.8]];
/** How far the lawn reaches from the middle of the museum. */
const LAWN_REACH = 120;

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

/**
 * Returns the parts of the lawn, which goes all round the wing, since the
 * Night Room's floor needs what's below it to be clear. It also leaves out
 * the way down to the lower floor.
 */
function listLawnParts(): readonly (readonly [x: Extent, z: Extent])[] {
    const all: Extent = [-LAWN_REACH, LAWN_REACH];
    return [
        [all, [-LAWN_REACH, WING_Z[0]]],
        [[-LAWN_REACH, WING_X[0]], WING_Z],
        [[WING_X[1], LAWN_REACH], WING_Z],
        [all, [WING_Z[1], STAIRWELL_Z[0]]],
        [[-LAWN_REACH, STAIRWELL_X[0]], STAIRWELL_Z],
        [[STAIRWELL_X[1], LAWN_REACH], STAIRWELL_Z],
        [all, [STAIRWELL_Z[1], LAWN_REACH]],
    ];
}

/** The stairs down to the lower floor, from the edge of the lobby to the wall beyond the landing. */
const STAIRWELL_X: Extent = [6.2, 10.2];
const STAIRWELL_Z: Extent = [15.5, 22.8];

type Face = 'west' | 'north' | 'east' | 'south' | 'top' | 'bottom';

/** A box that shows only from outside, and which of its faces are there. */
interface WingPart {
    readonly x: Extent;
    readonly y: Extent;
    readonly z: Extent;
    readonly faces: readonly Face[];
}

interface FacePlacement {
    readonly plane: PlaneGeometry;
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly rotationX: number;
    readonly rotationY: number;
}

/** Creates one face of a box, and works out where it goes. A plane faces +z, so each face is turned to look outward. */
function createFacePlacement(x: Extent, y: Extent, z: Extent, face: Face): FacePlacement {
    const middle = { x: (x[0] + x[1]) / 2, y: (y[0] + y[1]) / 2, z: (z[0] + z[1]) / 2, rotationX: 0, rotationY: 0 };
    const [sizeX, sizeY, sizeZ] = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
    switch (face) {
        case 'west': return { ...middle, plane: new PlaneGeometry({ width: sizeZ, height: sizeY }), x: x[0], rotationY: -Math.PI / 2 };
        case 'east': return { ...middle, plane: new PlaneGeometry({ width: sizeZ, height: sizeY }), x: x[1], rotationY: Math.PI / 2 };
        case 'north': return { ...middle, plane: new PlaneGeometry({ width: sizeX, height: sizeY }), z: z[0], rotationY: Math.PI };
        case 'south': return { ...middle, plane: new PlaneGeometry({ width: sizeX, height: sizeY }), z: z[1] };
        case 'top': return { ...middle, plane: new PlaneGeometry({ width: sizeX, height: sizeZ }), y: y[1], rotationX: -Math.PI / 2 };
        case 'bottom': return { ...middle, plane: new PlaneGeometry({ width: sizeX, height: sizeZ }), y: y[0], rotationX: Math.PI / 2 };
    }
}
