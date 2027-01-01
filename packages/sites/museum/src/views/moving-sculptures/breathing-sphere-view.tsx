/** @jsxImportSource @mvtjs/pixi-3d */

import { BatchedMesh3D, type Container3D, CylinderGeometry, Material3D, RenderPassBit, SphereGeometry } from '@pixi/3d';
import { setRefresh, setUpdate } from '@mvtjs/pixi-3d';
import { writeBarMatrix, writePlaceMatrix } from './bar-matrix';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BreathingSphereViewBindings {
    /** The middle of the sphere. */
    readonly x: number;
    readonly y: number;
    readonly z: number;
    /** How high the bars are that it hangs from. */
    readonly cableTop: number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A sphere made of six hoops, which opens to three times its size and closes
 * again. Each hoop is a ring of crossed bars, joined at their ends like the
 * arms of a pair of scissors. Every bar has a bend where it crosses the
 * other, which is what lets the ring open and stay round. It hangs by its
 * top joint, from a winch that takes in the cable as it opens, so its middle
 * stays where it is.
 */
export function BreathingSphereView({ x, y, z, cableTop, isShown }: BreathingSphereViewBindings): Container3D {
    const ways = listWays();
    const stopCount = HOOP_COLOURS.length * STOPS;
    const rod = new CylinderGeometry({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 6, openEnded: true });
    const ball = new SphereGeometry({ radius: 1, widthSegments: 10, heightSegments: 8 });
    const enamels = HOOP_COLOURS.map((baseColor) => new Material3D({ baseColor, roughness: 0.35 }));
    const steel = new Material3D({ baseColor: 0xf2f0ea, roughness: 0.4 });
    const drum = new CylinderGeometry({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 16 });
    const darkSteel = new Material3D({ baseColor: 0x5b5f64, roughness: 0.4, metallic: 0.3 });
    // Two halves of a bar between each stop on a hoop and the next, and a joint at both ends of every second stop
    const barCount = stopCount * 2;
    // And after those, the cable and the winch
    const cable = barCount + stopCount;
    const winch = cable + 1;
    const batch = new BatchedMesh3D({ size: winch + 1 });
    for (let i = 0; i < cable; i++) {
        batch.setGeometryAt(i, i < barCount ? rod : ball);
        batch.setMaterialAt(i, i < barCount ? enamels[Math.floor(i / (STOPS * 2))] : steel);
        batch.setPassesAt(i, RenderPassBit.OPAQUE);
    }
    batch.setGeometryAt(cable, rod);
    batch.setGeometryAt(winch, drum);
    for (const i of [cable, winch]) {
        batch.setMaterialAt(i, darkSteel);
        batch.setPassesAt(i, RenderPassBit.OPAQUE);
    }

    // Presentation state: how far through a breath it is, and which way it has turned
    let breathMs = BREATH_MS * 0.2;
    let turn = 0;
    const view = (
        <group x={x} y={y} z={z} visible={isShown} owns={[rod, ball, drum, ...enamels, steel, darkSteel]}>
            <group rotationY={() => turn}>{batch}</group>
        </group>
    );
    setUpdate(view, (deltaMs) => {
        if (!isShown()) return;
        breathMs = (breathMs + deltaMs) % BREATH_MS;
        turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
    });
    setRefresh(view, () => {
        if (!isShown()) return;
        const openness = 0.5 - 0.5 * Math.cos((breathMs / BREATH_MS) * 2 * Math.PI);
        // How far out the bars cross, and from that, how far out their two ends are
        const crossing = CLOSED + (OPEN - CLOSED) * openness;
        const middle = crossing * Math.cos(STEP);
        const spread = Math.sqrt(HALF_BAR ** 2 - (crossing * Math.sin(STEP)) ** 2);
        const { data, stride, offset } = batch.matrices;
        for (let i = 0; i < stopCount; i++) {
            // The bars cross at every odd stop, and meet at every even one
            const next = i % STOPS === STOPS - 1 ? i + 1 - STOPS : i + 1;
            const [joint, cross] = i % 2 === 0 ? EVEN : ODD;
            const from = (joint === 0 ? i : next) * 3;
            const to = (cross === 0 ? i : next) * 3;
            for (let end = 0; end < 2; end++) {
                const radius = end === 0 ? middle + spread : middle - spread;
                writeBarMatrix(
                    data, offset + (i * 2 + end) * stride, BAR_RADIUS,
                    ways[from] * radius, ways[from + 1] * radius, ways[from + 2] * radius, ways[to] * crossing, ways[to + 1] * crossing, ways[to + 2] * crossing,
                );
                // Each pair of stops has two joints
                if (i % 2 === 0) writePlaceMatrix(data, offset + (barCount + i + end) * stride, JOINT_RADIUS, ways[from] * radius, ways[from + 1] * radius, ways[from + 2] * radius);
            }
        }
        // Two hoops cross straight above the middle, so there's always a joint there to hang it by
        const roof = cableTop - y;
        writeBarMatrix(data, offset + cable * stride, CABLE_RADIUS, 0, middle + spread, 0, 0, roof - WINCH_HEIGHT, 0);
        writeBarMatrix(data, offset + winch * stride, WINCH_RADIUS, 0, roof - WINCH_HEIGHT, 0, 0, roof, 0);
        batch.matrices.update();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const BREATH_MS = 24_000;
const TURN_MS = 90_000;
/** Each hoop's colour. */
const HOOP_COLOURS: readonly number[] = [0xe5484d, 0xf2a33a, 0xf4d548, 0x46a86b, 0x3f8fd2, 0x8a5bc2];
/** How many stops there are round a hoop, where bars meet and cross by turns, and the angle from one to the next. */
const STOPS = 40;
const STEP = (2 * Math.PI) / STOPS;
/** How long a bar is from an end to its bend, which decides how large the sphere can be. */
const HALF_BAR = 0.205;
const BAR_RADIUS = 0.0125;
const JOINT_RADIUS = 0.019;
const CABLE_RADIUS = 0.006;
const WINCH_RADIUS = 0.07;
const WINCH_HEIGHT = 0.16;
/** How far out the bars cross when it's closed and when it's open. Closed any tighter, the inner joints would meet in the middle. */
const CLOSED = HALF_BAR * 1.2;
const OPEN = (HALF_BAR / Math.sin(STEP)) * 0.985;
/** Which of the stop and the one after it a half bar's joint is at, and which its bend is at: 0 for the stop, and 1 for the next. */
const EVEN = [0, 1] as const;
const ODD = [1, 0] as const;

/**
 * Returns the way out from the middle to each stop on each hoop. The hoops
 * go round the six axes of an icosahedron, and cross each other at every
 * fourth stop.
 */
function listWays(): Float32Array {
    const golden = (1 + Math.sqrt(5)) / 2;
    const axes = [[0, 1, golden], [0, 1, -golden], [1, golden, 0], [1, -golden, 0], [golden, 0, 1], [golden, 0, -1]];
    const corners = [...axes, ...axes.map((axis) => axis.map((part) => -part))];
    const ways: number[] = [];
    for (const axis of axes) {
        const [nx, ny, nz] = normalise(axis);
        // Where another hoop crosses it is the middle of an edge that's square to its axis
        const crossings = corners.flatMap((a) => corners.map((b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]))
            .filter((middle) => Math.abs(Math.hypot(...middle) - 2 * golden) < 1e-6 && Math.abs(middle[0] * nx + middle[1] * ny + middle[2] * nz) < 1e-6);
        const [ax, ay, az] = normalise(crossings[0]);
        const [bx, by, bz] = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
        for (let i = 0; i < STOPS; i++) {
            const cos = Math.cos(i * STEP);
            const sin = Math.sin(i * STEP);
            ways.push(ax * cos + bx * sin, ay * cos + by * sin, az * cos + bz * sin);
        }
    }
    return new Float32Array(ways);
}

function normalise(way: readonly number[]): number[] {
    const size = Math.hypot(...way);
    return way.map((part) => part / size);
}
