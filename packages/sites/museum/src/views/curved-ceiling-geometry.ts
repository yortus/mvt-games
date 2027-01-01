import { Geometry3D } from '@pixi/3d';
import type { CurvedCeiling, Dome, Vault } from '../data';
import type { Surroundings } from './blocks-geometry';
import { measureOpenness, toShade } from './openness';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates one geometry that holds every ceiling in `curvedCeilings`. Each
 * has an inside, an outside, and a rim round every hole. The boxes round
 * them give them a soft shade, as they do the blocks.
 */
export function createCurvedCeilingsGeometry(curvedCeilings: readonly CurvedCeiling[], { listBoxesNear, readShade }: Pick<Surroundings, 'listBoxesNear' | 'readShade'>): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    for (const curvedCeiling of curvedCeilings) addCeiling(curvedCeiling);
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        // A plain colour has no use for these. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
        uvs: new Float32Array((positions.length / 3) * 2),
        colors: new Float32Array(colors),
        indices: new Uint32Array(indices),
    });

    function addCeiling(curvedCeiling: CurvedCeiling): void {
        const { openings = [] } = curvedCeiling;
        const isDome = curvedCeiling.kind === 'dome';
        const place = isDome ? createDomePlacer(curvedCeiling) : createVaultPlacer(curvedCeiling);
        const alongRange = isDome ? [0, 1] as const : curvedCeiling.z;
        const alongStep = isDome ? 1 / (curvedCeiling.sides ?? DOME_PIECES) : 0.5;
        const alongCuts = cut(alongRange[0], alongRange[1], alongStep, openings.flatMap(({ along }) => along));
        const upCuts = cut(0, 1, isDome ? 1 / 12 : 1 / 24, openings.flatMap(({ up }) => up));
        const isOpen = (i: number, j: number): boolean => {
            if (i < 0 || j < 0 || i >= alongCuts.length - 1 || j >= upCuts.length - 1) return false;
            const along = (alongCuts[i] + alongCuts[i + 1]) / 2;
            const up = (upCuts[j] + upCuts[j + 1]) / 2;
            return openings.some((opening) => along > opening.along[0] && along < opening.along[1] && up > opening.up[0] && up < opening.up[1]);
        };
        for (let i = 0; i < alongCuts.length - 1; i++) {
            for (let j = 0; j < upCuts.length - 1; j++) {
                if (isOpen(i, j)) continue;
                const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
                for (const isOutside of [false, true]) addPiece([a, b, c, d], isOutside);
                // A rim where there's a hole beside this piece, or where the ceiling stops at the top of a dome
                if (isOpen(i - 1, j)) addRim(a, d);
                if (isOpen(i + 1, j)) addRim(c, b);
                if (isOpen(i, j - 1)) addRim(b, a);
                if (isOpen(i, j + 1) || (isDome && curvedCeiling.holeRadius > 0 && j === upCuts.length - 2)) addRim(d, c);
            }
        }

        function findPlace([i, j]: readonly [number, number], out: number): Point {
            return place(alongCuts[i], upCuts[j], out);
        }

        /** Adds one piece of the inside, or of the outside. */
        function addPiece(corners: readonly (readonly [number, number])[], isOutside: boolean): void {
            const out = isOutside ? THICKNESS : 0;
            const at = corners.map((corner) => findPlace(corner, out));
            // The way out from the ceiling is from the inside of each corner to its outside
            const ways = corners.map((corner) => {
                const way = subtract(findPlace(corner, THICKNESS), findPlace(corner, 0));
                return isOutside ? way : scale(way, -1);
            });
            // Flat sides are lit as flat
            const flat = normalise(ways.reduce(add));
            addQuad(at, isDome && curvedCeiling.sides !== undefined ? [flat, flat, flat, flat] : ways.map(normalise));
        }

        function addRim(from: readonly [number, number], to: readonly [number, number]): void {
            const at = [findPlace(from, 0), findPlace(to, 0), findPlace(to, THICKNESS), findPlace(from, THICKNESS)];
            const normal = normalise(cross(subtract(at[1], at[0]), subtract(at[3], at[0])));
            // It faces into the hole, which is away from the middle of the piece that it edges
            addQuad(at, [normal, normal, normal, normal], true);
        }
    }

    /** Adds a piece with four corners, wound so that it shows from the side that its normals point to. A rim shows from both. */
    function addQuad(at: readonly Point[], ways: readonly Point[], isTwoSided = false): void {
        const first = positions.length / 3;
        at.forEach((point, i) => {
            const shade = readShade?.() ?? measureShade(point, ways[i]);
            positions.push(...point);
            normals.push(...ways[i]);
            colors.push(shade, shade, shade, 1);
        });
        const facing = dot(cross(subtract(at[1], at[0]), subtract(at[2], at[0])), ways[0]);
        const isForward = facing >= 0;
        if (isForward || isTwoSided) indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
        if (!isForward || isTwoSided) indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
    }

    function measureShade(point: Point, way: Point): number {
        const [x, y, z] = add(point, scale(way, 0.03));
        return toShade(measureOpenness(listBoxesNear(x, y, z), x, y, z, way[0], way[1], way[2]));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Point = readonly [x: number, y: number, z: number];
/** Returns a place on a ceiling: along it, up it, and out from its inside. */
type Placer = (along: number, up: number, out: number) => Point;

const THICKNESS = 0.12;
/** How many pieces go round a dome. */
const DOME_PIECES = 64;

function createDomePlacer({ x, z, radius, northRadius = radius, holeRadius, base, rise, sides, turn = 0 }: Dome): Placer {
    const lastAngle = Math.acos(holeRadius / radius);
    return (along, up, out) => {
        const angle = turn + along * 2 * Math.PI;
        // One with flat sides leans in by the same amount all the way up
        const isRound = sides === undefined;
        const outward = isRound ? (radius + out) * Math.cos(up * lastAngle) : radius + out + (holeRadius - radius) * up;
        const height = isRound ? (rise + Math.sign(rise) * out) * Math.sin(up * lastAngle) : rise * up + Math.sign(rise) * out;
        return [x + outward * Math.cos(angle), base + height, z + outward * Math.sin(angle) * (northRadius / radius)];
    };
}

function createVaultPlacer({ x, base, rise }: Vault): Placer {
    const middle = (x[0] + x[1]) / 2;
    const half = (x[1] - x[0]) / 2;
    return (along, up, out) => {
        const angle = Math.PI * (1 - up);
        return [middle + (half + out) * Math.cos(angle), base + (rise + out) * Math.sin(angle), along];
    };
}

/** Returns the places to cut at, from `low` to `high`: every `step`, and at each of `edges`. */
function cut(low: number, high: number, step: number, edges: readonly number[]): number[] {
    const cuts = [low, high, ...edges.filter((edge) => edge > low + 1e-6 && edge < high - 1e-6)];
    const count = Math.round((high - low) / step);
    for (let i = 1; i < count; i++) cuts.push(low + ((high - low) * i) / count);
    return cuts.sort((a, b) => a - b).filter((each, i, all) => i === 0 || each - all[i - 1] > 1e-6);
}

function add(a: Point, b: Point): Point {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function subtract(a: Point, b: Point): Point {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale(a: Point, by: number): Point {
    return [a[0] * by, a[1] * by, a[2] * by];
}

function dot(a: Point, b: Point): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Point, b: Point): Point {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normalise(a: Point): Point {
    const size = Math.hypot(...a) || 1;
    return scale(a, 1 / size);
}
