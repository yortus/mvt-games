import type { Geometry3D } from '@pixi/3d';
import { createMeshParts, type MeshColour, type Point } from './mesh-parts';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a chessboard with a knight's tour above it, standing on the
 * origin. The knight lands on every square once. Each move is a rod, and
 * takes it a little higher than the last, so the path never meets itself.
 */
export function createKnightsTourGeometry(): Geometry3D {
    const { addTube, addBox, createGeometry } = createMeshParts();
    addBox([0, 0.5 * BOARD_HEIGHT, 0], [SQUARE * SIDE + 0.03, BOARD_HEIGHT, SQUARE * SIDE + 0.03], DARK);
    const tour = findKnightsTour();
    tour.forEach((square, i) => {
        const column = square % SIDE;
        const row = Math.floor(square / SIDE);
        if ((column + row) % 2 === 0) addBox([findPlace(column), BOARD_HEIGHT, findPlace(row)], [SQUARE, 0.004, SQUARE], LIGHT);
        const colour = findColour(i / (tour.length - 1));
        const place = findStop(i);
        addBox(place, [0.032, 0.032, 0.032], colour);
        if (i > 0) addTube(findStop(i - 1), place, ROD_RADIUS, colour);
    });
    return createGeometry();

    function findStop(i: number): Point {
        return [findPlace(tour[i] % SIDE), BOARD_HEIGHT + 0.03 + (i / tour.length) * CLIMB, findPlace(Math.floor(tour[i] / SIDE))];
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SIDE = 8;
const SQUARE = 0.098;
const BOARD_HEIGHT = 0.035;
const CLIMB = 0.95;
const ROD_RADIUS = 0.0105;
const DARK: MeshColour = [0.055, 0.035, 0.028];
const LIGHT: MeshColour = [0.72, 0.60, 0.44];
const MOVES: readonly (readonly [number, number])[] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

function findPlace(index: number): number {
    return (index - (SIDE - 1) / 2) * SQUARE;
}

function findColour(share: number): MeshColour {
    return [0.02 + 0.62 * share, 0.12 + 0.10 * share, 0.24 - 0.22 * share];
}

/** Finds a tour from one corner, with a rule from 1823: always go to the square with the fewest ways on from it. */
function findKnightsTour(): number[] {
    const tour = [0];
    const visited = new Set(tour);
    while (tour.length < SIDE * SIDE) {
        const choices = listWaysOn(tour[tour.length - 1], visited);
        if (choices.length === 0) throw new Error(`museum: the knight got stuck after ${tour.length} squares`);
        const next = choices.reduce((best, each) => (listWaysOn(each, visited).length < listWaysOn(best, visited).length ? each : best));
        tour.push(next);
        visited.add(next);
    }
    return tour;
}

function listWaysOn(square: number, visited: ReadonlySet<number>): number[] {
    const column = square % SIDE;
    const row = Math.floor(square / SIDE);
    return MOVES.map(([across, down]) => [column + across, row + down])
        .filter(([x, y]) => x >= 0 && x < SIDE && y >= 0 && y < SIDE && !visited.has(y * SIDE + x))
        .map(([x, y]) => y * SIDE + x);
}
