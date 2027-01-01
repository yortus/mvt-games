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
    /** Returns the height that a wire hangs from, by how far it is from the middle, to the east. */
    readonly findRoof: (x: number) => number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A cloud of spheres on wires, over the middle of the atrium. Motors in the
 * roof would raise and lower them, each on its own, so that together they
 * draw a wave, rings, a dome, a saddle and a spiral in the air, one after
 * another.
 */
export function RisingSpheresView({ x, z, middleY, findRoof, isShown }: RisingSpheresViewBindings): Container3D {
    const places = listPlaces();
    const ball = new SphereGeometry({ radius: 1, widthSegments: 20, heightSegments: 14 });
    const wire = new CylinderGeometry({ radiusTop: 1, radiusBottom: 1, height: 1, radialSegments: 5, openEnded: true });
    const enamels = RING_COLOURS.map((baseColor) => new Material3D({ baseColor, roughness: 0.3 }));
    // Clear enough to look thinner than they are. Any thinner, and a wire would break up into dashes on the screen
    const steel = new Material3D({ baseColor: 0x6d7378, roughness: 0.5, alpha: 0.45, alphaMode: 'blend' });
    // The balls, and then the wires
    const batch = new BatchedMesh3D({ size: places.length * 2 });
    places.forEach(({ ring }, i) => {
        batch.setGeometryAt(i, ball);
        batch.setMaterialAt(i, enamels[ring]);
        batch.setPassesAt(i, RenderPassBit.OPAQUE);
        batch.setGeometryAt(places.length + i, wire);
        batch.setMaterialAt(places.length + i, steel);
        batch.setPassesAt(places.length + i, RenderPassBit.TRANSPARENT);
    });

    // Presentation state
    const cycle = createShapeCycle({ count: SHAPES.length, holdMs: 11_000, changeMs: 6000 });
    let seconds = 0;
    const view = <group x={x} z={z} visible={isShown} owns={[ball, wire, ...enamels, steel]}>{batch}</group>;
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
            writeBarMatrix(data, offset + (places.length + i) * stride, WIRE_RADIUS, place.x, y, place.z, place.x, findRoof(place.x), place.z);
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

const RING_COUNT = 7;
const SPACING = 0.4;
const OUTERMOST = RING_COUNT * SPACING;
const BALL_RADIUS = 0.078;
const WIRE_RADIUS = 0.006;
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
            const z = r * (Math.sqrt(3) / 2) * SPACING;
            places.push({ x, z, out: Math.hypot(x, z), angle: Math.atan2(z, x), ring: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) });
        }
    }
    return places;
}
