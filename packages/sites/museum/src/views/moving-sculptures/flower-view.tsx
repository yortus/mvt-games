/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CylinderGeometry, IcosahedronGeometry, Material3D } from '@pixi/3d';
import { setRefresh, setUpdate } from '@mvtjs/pixi-3d';
import { createMovingGrid } from './moving-grid';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FlowerViewBindings {
    readonly x: number;
    /** The height of the soil that it grows from. */
    readonly y: number;
    readonly z: number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A flower as wide as a table, which opens and closes as a water lily does
 * from morning to evening. Its outer petals go first, and each ring inside
 * them follows a little later.
 */
export function FlowerView({ x, y, z, isShown }: FlowerViewBindings): Container3D {
    const petals = createMovingGrid({ columns: COLUMNS, rows: ROWS, copies: PETAL_COUNT, findColour });
    const satin = new Material3D({ baseColor: 0xffffff, roughness: 0.5, vertexColors: true, doubleSided: true });
    const green = new Material3D({ baseColor: 0x4d7d3c, roughness: 0.7 });
    const pollen = new Material3D({ baseColor: 0xf2b72e, roughness: 0.6 });
    const stem = new CylinderGeometry({ radiusTop: 0.07, radiusBottom: 0.055, height: STEM_HEIGHT, radialSegments: 14 });
    const heart = new IcosahedronGeometry({ radius: 0.085, detail: 3 });
    const stamen = new CylinderGeometry({ radiusTop: 0.009, radiusBottom: 0.005, height: 0.22, radialSegments: 5 });
    // How far along the middle of a petal is from the stem, how high, and which way it leans there. Every petal in a ring has the same one
    const outs = new Float32Array(ROWS);
    const heights = new Float32Array(ROWS);
    const leans = new Float32Array(ROWS);

    // Presentation state: how far through its day it is
    let dayMs = DAY_MS * 0.16;
    const view = (
        <group x={x} y={y} z={z} scale={SIZE} visible={isShown} owns={[petals.geometry, satin, green, pollen, stem, heart, stamen]}>
            <mesh geometry={stem} material={green} castShadow={false} y={STEM_HEIGHT / 2} />
            <group y={STEM_HEIGHT}>
                <mesh geometry={petals.geometry} material={satin} castShadow={false} />
                <mesh geometry={heart} material={pollen} castShadow={false} y={0.05} />
                {Array.from({ length: STAMEN_COUNT }, (_, i) => {
                    const angle = i * 2.39996;
                    const lean = 0.18 + 0.5 * Math.sqrt(i / STAMEN_COUNT);
                    const out = 0.05 + 0.11 * Math.sin(lean);
                    return <mesh geometry={stamen} material={pollen} castShadow={false} x={out * Math.cos(angle)} y={0.05 + 0.11 * Math.cos(lean)} z={out * Math.sin(angle)} rotationZ={-lean * Math.cos(angle)} rotationX={lean * Math.sin(angle)} />;
                })}
            </group>
        </group>
    );
    setUpdate(view, (deltaMs) => {
        if (isShown()) dayMs = (dayMs + deltaMs) % DAY_MS;
    });
    setRefresh(view, () => {
        if (!isShown()) return;
        let copy = 0;
        for (let ring = 0; ring < RINGS.length; ring++) {
            const { count, length, turn, closedLean, openLean } = RINGS[ring];
            measureMiddle(length, closedLean, openLean, findOpenness(dayMs / DAY_MS - ring * RING_DELAY));
            for (let i = 0; i < count; i++) writePetal(copy++, turn + (i / count) * 2 * Math.PI, length);
        }
        petals.finish();
    });
    return view;

    /** Follows the middle of a petal from the stem to its tip. A closed one curls in over the heart, and an open one curls back. */
    function measureMiddle(length: number, closedLean: number, openLean: number, openness: number): void {
        const step = length / (ROWS - 1);
        const start = closedLean + (openLean - closedLean) * openness;
        const curl = CLOSED_CURL + (OPEN_CURL - CLOSED_CURL) * openness;
        let out = 0.05;
        let height = 0;
        for (let row = 0; row < ROWS; row++) {
            const lean = start + curl * (row / (ROWS - 1)) ** 1.4;
            outs[row] = out;
            heights[row] = height;
            leans[row] = lean;
            out += Math.sin(lean) * step;
            height += Math.cos(lean) * step;
        }
    }

    /** Writes one petal, in the direction `angle` from the stem. */
    function writePetal(copy: number, angle: number, length: number): void {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        for (let row = 0; row < ROWS; row++) {
            const along = row / (ROWS - 1);
            // Narrow at the stem, widest past the middle, and pointed
            const halfWidth = length * 0.27 * Math.sin(Math.PI * along ** 0.8) ** 0.75 + 0.02 * (1 - along);
            for (let column = 0; column < COLUMNS; column++) {
                const side = (column / (COLUMNS - 1)) * 2 - 1;
                // It's a shallow trough, whose sides rise toward the heart
                const rise = halfWidth * 0.42 * side * side;
                const out = outs[row] - rise * Math.cos(leans[row]);
                const across = halfWidth * side * 0.94;
                const at = ((copy * ROWS + row) * COLUMNS + column) * 3;
                petals.positions[at] = out * cos - across * sin;
                petals.positions[at + 1] = heights[row] + rise * Math.sin(leans[row]);
                petals.positions[at + 2] = out * sin + across * cos;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A ring of petals. A lean is measured from straight up, at the stem, in radians. */
interface PetalRing {
    readonly count: number;
    readonly length: number;
    readonly turn: number;
    readonly closedLean: number;
    readonly openLean: number;
}

/** How large it is, beside the lengths below. */
const SIZE = 1.22;
const COLUMNS = 9;
const ROWS = 15;
/** The rings, from the outside in. Each is turned so that its petals show between those outside it. */
const RINGS: readonly PetalRing[] = [
    { count: 8, length: 0.98, turn: 0, closedLean: 0.62, openLean: 1.42 },
    { count: 8, length: 0.92, turn: Math.PI / 8, closedLean: 0.55, openLean: 1.12 },
    { count: 7, length: 0.8, turn: 0.2, closedLean: 0.48, openLean: 0.82 },
    { count: 5, length: 0.62, turn: 0.5, closedLean: 0.4, openLean: 0.55 },
];
const PETAL_COUNT = RINGS.reduce((sum, ring) => sum + ring.count, 0);
const CLOSED_CURL = -1.05;
const OPEN_CURL = 0.35;
const STEM_HEIGHT = 0.42;
const STAMEN_COUNT = 34;
/** How long it takes to open and close again, and how long after each ring the next one follows, as a share of that. */
const DAY_MS = 44_000;
const RING_DELAY = 0.035;

/** Returns how open a ring is at a time of its day, from 0 to 1. It's shut for a while, opens, stays open for longer, and closes. */
function findOpenness(day: number): number {
    const at = day - Math.floor(day);
    return smooth((at - 0.1) / 0.3) * (1 - smooth((at - 0.65) / 0.3));
}

function smooth(share: number): number {
    const part = Math.min(1, Math.max(0, share));
    return part * part * (3 - 2 * part);
}

/** Pale at the stem and rose at the tip, with the outer ring the deepest. */
function findColour(across: number, up: number, copy: number): readonly [number, number, number] {
    const depth = up ** 1.3 * (copy < RINGS[0].count ? 1 : copy < RINGS[0].count + RINGS[1].count ? 0.78 : 0.55);
    // Fine veins run along it
    const vein = 1 - 0.1 * Math.cos(across * 8 * Math.PI) ** 8;
    return [(0.86 - 0.2 * depth) * vein, (0.7 - 0.67 * depth) * vein, (0.58 - 0.4 * depth) * vein];
}
