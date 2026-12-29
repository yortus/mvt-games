import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a sea shell, standing on the origin with its point at the top. It's
 * a ring that goes round and down, and grows by the same share with every
 * turn, so each turn is a larger copy of the last.
 */
export function createShellGeometry(): Geometry3D {
    const positions = new Float32Array((ALONG + 1) * (ROUND + 1) * 3);
    const normals = new Float32Array(positions.length);
    const uvs = new Float32Array((positions.length / 3) * 2);
    const colors = new Float32Array((positions.length / 3) * 4);
    const indices = new Uint32Array(ALONG * ROUND * 6);
    let lowest = Infinity;
    let highest = -Infinity;
    for (let i = 0; i <= ALONG; i++) {
        for (let j = 0; j <= ROUND; j++) {
            const along = i / ALONG;
            const round = (j / ROUND) * 2 * Math.PI;
            const at = i * (ROUND + 1) + j;
            const point = placeOnShell(along, round);
            const onward = placeOnShell(along + 1e-4, round);
            const across = placeOnShell(along, round + 1e-3);
            positions.set(point, at * 3);
            lowest = Math.min(lowest, point[1]);
            highest = Math.max(highest, point[1]);
            // The normal is square to both directions along the surface
            const a = [onward[0] - point[0], onward[1] - point[1], onward[2] - point[2]];
            const b = [across[0] - point[0], across[1] - point[1], across[2] - point[2]];
            const normal = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]];
            const size = Math.hypot(normal[0], normal[1], normal[2]) || 1;
            normals.set(normal.map((each) => each / size), at * 3);
            colors.set(paintShell(along, round), at * 4);
        }
    }
    const scale = SHELL_HEIGHT / (highest - lowest);
    for (let at = 0; at < positions.length; at += 3) {
        positions[at] *= scale;
        positions[at + 1] = (positions[at + 1] - lowest) * scale;
        positions[at + 2] *= scale;
    }
    let index = 0;
    for (let i = 0; i < ALONG; i++) {
        for (let j = 0; j < ROUND; j++) {
            const a = i * (ROUND + 1) + j;
            const b = a + ROUND + 1;
            for (const corner of [a, a + 1, b, b, a + 1, b + 1]) indices[index++] = corner;
        }
    }
    return new Geometry3D({ positions, normals, uvs, colors, indices });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How finely it's drawn, along its spiral and round it, and how tall it stands, in metres. */
const ALONG = 640;
const ROUND = 36;
const SHELL_HEIGHT = 1.15;
const TURNS = 8;
/** How much larger the ring is after each turn. */
const GROWTH = 1.52;
const RIBS_PER_TURN = 14;

function placeOnShell(along: number, round: number): [x: number, y: number, z: number] {
    const turns = along * TURNS;
    const size = GROWTH ** (turns - TURNS);
    const angle = turns * 2 * Math.PI;
    // Ribs run across each turn, and fade toward its underside
    const rib = 1 + 0.055 * Math.cos(turns * RIBS_PER_TURN * 2 * Math.PI) * (0.5 + 0.5 * Math.sin(round));
    // The mouth flares a little at the very end
    const flare = 1 + 0.22 * Math.max(0, (along - 0.97) / 0.03) ** 2;
    const out = size * (0.78 + 0.94 * rib * flare * Math.cos(round));
    const up = size * (-3.1 + 1.12 * rib * flare * Math.sin(round));
    return [out * Math.cos(angle), up, out * Math.sin(angle)];
}

/** Cream, with a rust band along each turn, and flecks of rust above it. The colours are linear, not sRGB. */
function paintShell(along: number, round: number): [number, number, number, number] {
    const turns = along * TURNS;
    const height = Math.sin(round);
    const band = smoothStep(0.16, 0.04, Math.abs(height - 0.12));
    const fleck = smoothStep(0.25, 0.75, Math.sin(turns * RIBS_PER_TURN * Math.PI + 2.5 * height)) * smoothStep(0.3, 0.6, height);
    const rust = Math.min(1, 0.85 * band + 0.7 * fleck);
    return [mix(0.80, 0.34, rust), mix(0.62, 0.09, rust), mix(0.44, 0.03, rust), 1];
}

function mix(from: number, to: number, part: number): number {
    return from + (to - from) * part;
}

function smoothStep(from: number, to: number, value: number): number {
    const part = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return part * part * (3 - 2 * part);
}
