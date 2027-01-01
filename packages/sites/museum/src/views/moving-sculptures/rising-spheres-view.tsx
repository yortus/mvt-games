/** @jsxImportSource @mvtjs/pixi-3d */

import { BatchedMesh3D, type Container3D, CylinderGeometry, Material3D, RenderPassBit, SphereGeometry } from '@pixi/3d';
import { setRefresh, setUpdate } from '@mvtjs/pixi-3d';
import { writeBarMatrix, writePlaceMatrix } from './bar-matrix';
import { createShapeCycle } from './shape-cycle';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface RisingSpheresViewBindings {
    readonly x: number;
    readonly z: number;
    /** The height that the spheres rise and fall round. */
    readonly middleY: number;
    /** Returns the height of the roof, by how far it is from the middle, to the east. */
    readonly findRoof: (x: number) => number;
    /** Where the roof's steel arches are, which cross it from west to east. The grid hangs from those that are over it. */
    readonly archZs: readonly number[];
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A cloud of spheres on wires, over the middle of the atrium. The wires
 * hang from a steel grid under the roof, with a bar over each row of them.
 * Motors in the grid would raise and lower the spheres, each on its own, so
 * that together they draw a wave, rings, a dome, a saddle and a spiral in
 * the air, one after another.
 */
export function RisingSpheresView({ x, z, middleY, findRoof, archZs, isShown }: RisingSpheresViewBindings): Container3D {
    const places = listPlaces();
    // Flat, and just under the roof at its two ends, where the roof is lowest
    const gridY = findRoof(OUTERMOST) - GRID_DROP;
    const gridBars = listGridBars(gridY, findRoof(BEAM_X), archZs.map((archZ) => archZ - z));
    const ball = new SphereGeometry({ radius: 1, widthSegments: 20, heightSegments: 14 });
    const wire = new CylinderGeometry({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 5, openEnded: true });
    const enamels = RING_COLOURS.map((baseColor) => new Material3D({ baseColor, roughness: 0.3 }));
    // Clear enough to look thinner than they are. Any thinner, and a wire would break up into dashes on the screen
    const steel = new Material3D({ baseColor: 0x6d7378, roughness: 0.5, alpha: 0.45, alphaMode: 'blend' });
    const gridSteel = new Material3D({ baseColor: 0x5b5f64, roughness: 0.4, metallic: 0.3 });
    // The balls, then the wires, and then the grid
    const batch = new BatchedMesh3D({ size: places.length * 2 + gridBars.length });
    places.forEach(({ ring }, i) => {
        batch.setGeometryAt(i, ball);
        batch.setMaterialAt(i, enamels[ring]);
        batch.setPassesAt(i, RenderPassBit.OPAQUE);
        batch.setGeometryAt(places.length + i, wire);
        batch.setMaterialAt(places.length + i, steel);
        batch.setPassesAt(places.length + i, RenderPassBit.TRANSPARENT);
    });
    gridBars.forEach(({ radius, from, to }, i) => {
        const at = places.length * 2 + i;
        batch.setGeometryAt(at, wire);
        batch.setMaterialAt(at, gridSteel);
        batch.setPassesAt(at, RenderPassBit.OPAQUE);
        writeBarMatrix(batch.matrices.data, batch.matrices.offset + at * batch.matrices.stride, radius, ...from, ...to);
    });

    // Presentation state
    const cycle = createShapeCycle({ count: SHAPES.length, holdMs: 11_000, changeMs: 6000 });
    let seconds = 0;
    const view = <group x={x} z={z} visible={isShown} owns={[ball, wire, ...enamels, steel, gridSteel]}>{batch}</group>;
    setUpdate(view, (deltaMs) => {
        if (!isShown()) return;
        seconds += deltaMs / 1000;
        cycle.update(deltaMs);
    });
    setRefresh(view, () => {
        if (!isShown()) return;
        const { data, stride, offset } = batch.matrices;
        const { from, to, share } = cycle;
        for (let i = 0; i < places.length; i++) {
            const place = places[i];
            const height = SHAPES[from](place, seconds) * (1 - share) + SHAPES[to](place, seconds) * share;
            const y = middleY + height * REACH;
            writePlaceMatrix(data, offset + i * stride, BALL_RADIUS, place.x, y, place.z);
            writeBarMatrix(data, offset + (places.length + i) * stride, WIRE_RADIUS, place.x, y, place.z, place.x, gridY, place.z);
        }
        batch.matrices.update();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Where a sphere hangs: on the floor plan, how far out and which way that is, and which ring it's in. */
interface Place {
    readonly x: number;
    readonly z: number;
    readonly out: number;
    readonly angle: number;
    readonly ring: number;
}

type Point = readonly [x: number, y: number, z: number];

/** One bar of the grid that the wires hang from. */
interface GridBar {
    readonly radius: number;
    readonly from: Point;
    readonly to: Point;
}

const RING_COUNT = 7;
const SPACING = 0.4;
const OUTERMOST = RING_COUNT * SPACING;
const BALL_RADIUS = 0.078;
const WIRE_RADIUS = 0.006;
/** How far from one row of spheres to the next. */
const ROW_SPACING = (Math.sqrt(3) / 2) * SPACING;
/** How far the grid is below the roof at its two ends. */
const GRID_DROP = 0.3;
const GRID_BAR_RADIUS = 0.014;
/** The two beams that carry the bars, and how far each is from the middle. The rods up to the roof are as thick. */
const BEAM_RADIUS = 0.028;
const BEAM_X = 1.2;
/** How far up and down from the middle a sphere can go, in metres. */
const REACH = 1.25;
/** Each ring's colour, from the middle out. */
const RING_COLOURS: readonly number[] = [0xffc24a, 0xffab3d, 0xf98a3c, 0xe9643f, 0xd1434f, 0xa53668, 0x6f3380, 0x3f3a8c];

/** How high each sphere is, from -1 to 1, in each shape. All but the dome keep moving. */
const SHAPES: readonly ((place: Place, seconds: number) => number)[] = [
    ({ x, z }, seconds) => 0.62 * Math.sin(1.25 * x + 0.9 * seconds) + 0.38 * Math.cos(1.1 * z - 0.55 * seconds),
    ({ out }, seconds) => Math.cos(3 * out - 1.7 * seconds) / (1 + 0.35 * out),
    ({ out }) => 2 * Math.sqrt(Math.max(0, 1 - (out / (OUTERMOST * 1.03)) ** 2)) - 1,
    ({ out, angle }, seconds) => (out / OUTERMOST) ** 2 * Math.cos(2 * angle + 0.4 * seconds),
    ({ out, angle }, seconds) => 0.9 * Math.sin(angle + 1.9 * out - 0.8 * seconds) * Math.min(1, out),
];

/** Returns where the spheres hang: in rings with six sides, like the cells of a honeycomb. */
function listPlaces(): Place[] {
    const places: Place[] = [];
    for (let q = -RING_COUNT; q <= RING_COUNT; q++) {
        for (let r = Math.max(-RING_COUNT, -q - RING_COUNT); r <= Math.min(RING_COUNT, RING_COUNT - q); r++) {
            const x = (q + r / 2) * SPACING;
            const z = r * ROW_SPACING;
            places.push({ x, z, out: Math.hypot(x, z), angle: Math.atan2(z, x), ring: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) });
        }
    }
    return places;
}

/**
 * Returns the bars of a grid with six sides, at the height `y`: one over each
 * row of spheres, an edge round them, two beams across them, and a rod from
 * each beam up to every arch in `archZs` that it passes under.
 */
function listGridBars(y: number, roofY: number, archZs: readonly number[]): GridBar[] {
    const bars: GridBar[] = [];
    const depth = RING_COUNT * ROW_SPACING;
    for (let r = -RING_COUNT; r <= RING_COUNT; r++) {
        const reach = OUTERMOST - (Math.abs(r) / 2) * SPACING;
        addBar(GRID_BAR_RADIUS, [-reach, y, r * ROW_SPACING], [reach, y, r * ROW_SPACING]);
    }
    // The first and last rows are two of its edges already
    for (const side of [-1, 1]) {
        for (const end of [-1, 1]) addBar(GRID_BAR_RADIUS, [side * OUTERMOST, y, 0], [(side * OUTERMOST) / 2, y, end * depth]);
        const x = side * BEAM_X;
        addBar(BEAM_RADIUS, [x, y, -depth], [x, y, depth]);
        for (const z of archZs) if (Math.abs(z) <= depth) addBar(BEAM_RADIUS, [x, y, z], [x, roofY, z]);
    }
    return bars;

    function addBar(radius: number, from: Point, to: Point): void {
        bars.push({ radius, from, to });
    }
}
