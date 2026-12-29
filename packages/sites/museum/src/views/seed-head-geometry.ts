import { Geometry3D, IcosahedronGeometry } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a globe of seeds, standing on the origin. Each seed is turned round
 * the globe from the last by the golden angle, as in a real seed head, and
 * the spirals come of that by themselves.
 */
export function createSeedHeadGeometry(): Geometry3D {
    const seed = new IcosahedronGeometry({ radius: 1, detail: 1 });
    const seedPositions = seed.positions;
    const seedIndices = seed.indices;
    const cornerCount = seedPositions.length / 3;
    const positions = new Float32Array(SEED_COUNT * seedPositions.length);
    const normals = new Float32Array(positions.length);
    const uvs = new Float32Array((positions.length / 3) * 2);
    const colors = new Float32Array((positions.length / 3) * 4);
    const indices = new Uint32Array(SEED_COUNT * seedIndices.length);

    for (let i = 0; i < SEED_COUNT; i++) {
        // From the top of the globe to near its foot, with the same room for every seed
        const part = (i + 0.5) / SEED_COUNT;
        const up = 1 - part * (1 + FOOT);
        const across = Math.sqrt(1 - up * up);
        const angle = i * GOLDEN_ANGLE;
        const outX = across * Math.cos(angle);
        const outZ = across * Math.sin(angle);
        // Along the surface, straight down it and straight round it
        const downX = up * Math.cos(angle);
        const downY = -across;
        const downZ = up * Math.sin(angle);
        const roundX = -Math.sin(angle);
        const roundZ = Math.cos(angle);
        const size = SEED_SIZE * (0.55 + 0.45 * Math.min(1, part * 5));
        const colour = mixColours(YOUNG, OLD, part);
        for (let corner = 0; corner < cornerCount; corner++) {
            const from = corner * 3;
            const [a, b, c] = [seedPositions[from], seedPositions[from + 1], seedPositions[from + 2]];
            // Longer outward than it's wide, and pointed at its outer end
            const narrow = 1 - 0.45 * Math.max(0, c);
            const down = a * size * 0.95 * narrow - 0.35 * size * Math.max(0, c);
            const round = b * size * 0.8 * narrow;
            const out = RADIUS + c * size * 1.5;
            const at = (i * cornerCount + corner) * 3;
            positions[at] = outX * out + downX * down + roundX * round;
            positions[at + 1] = up * out + downY * down + RADIUS * FOOT + 0.06;
            positions[at + 2] = outZ * out + downZ * down + roundZ * round;
            const [nd, nr, no] = [a / 0.95, b / 0.8, c / 1.5];
            const length = Math.hypot(nd, nr, no);
            normals[at] = (outX * no + downX * nd + roundX * nr) / length;
            normals[at + 1] = (up * no + downY * nd) / length;
            normals[at + 2] = (outZ * no + downZ * nd + roundZ * nr) / length;
            // Darker where it goes in among the others
            const shade = 0.25 + 0.75 * Math.max(0, 0.5 + 0.5 * c);
            colors.set([colour[0] * shade, colour[1] * shade, colour[2] * shade, 1], (i * cornerCount + corner) * 4);
        }
        for (let j = 0; j < seedIndices.length; j++) indices[i * seedIndices.length + j] = seedIndices[j] + i * cornerCount;
    }
    seed.destroy(true);
    return new Geometry3D({ positions, normals, uvs, colors, indices });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Colour = readonly [red: number, green: number, blue: number];

const SEED_COUNT = 420;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** The globe's size, and how far down it the seeds reach, where 1 is all the way. */
const RADIUS = 0.44;
const FOOT = 0.86;
const SEED_SIZE = 0.042;
/** The colours of the newest seeds, at the top, and the oldest. */
const YOUNG: Colour = [0.78, 0.66, 0.16];
const OLD: Colour = [0.40, 0.12, 0.04];

function mixColours(from: Colour, to: Colour, part: number): Colour {
    return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part, from[2] + (to[2] - from[2]) * part];
}
