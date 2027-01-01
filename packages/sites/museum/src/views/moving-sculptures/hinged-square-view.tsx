/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CylinderGeometry, Material3D } from '@pixi/3d';
import { setUpdate } from '@mvtjs/pixi-3d';
import { createPrismGeometry } from './prism-geometry';
import { createShapeCycle } from './shape-cycle';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface HingedSquareViewBindings {
    readonly x: number;
    /** The height of its foot. */
    readonly y: number;
    readonly z: number;
    /** The way it faces. */
    readonly facing: number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A triangle in four pieces, on a round board that leans back. The pieces are
 * joined by three hinges. They swing round, and close up again as a square
 * of just the same area.
 */
export function HingedSquareView({ x, y, z, facing, isShown }: HingedSquareViewBindings): Container3D {
    const plates = PIECES.map((corners) => createPrismGeometry(corners.map(([cornerX, cornerY]) => [cornerX * SCALE, cornerY * SCALE] as const), DEPTH));
    const enamels = COLOURS.map((baseColor) => new Material3D({ baseColor, roughness: 0.4 }));
    const board = new CylinderGeometry({ radiusTop: BOARD_RADIUS, radiusBottom: BOARD_RADIUS, height: 0.05, radialSegments: 64 });
    const slate = new Material3D({ baseColor: 0x2c2f36, roughness: 0.7 });
    const pin = new CylinderGeometry({ radiusTop: 0.017, radiusBottom: 0.017, height: DEPTH + 0.02, radialSegments: 16 });
    const leg = new CylinderGeometry({ radiusTop: 0.025, radiusBottom: 0.025, height: 0.8, radialSegments: 12 });
    const steel = new Material3D({ baseColor: 0xd8dadd, roughness: 0.3 });

    // Presentation state
    const cycle = createShapeCycle({ count: 2, holdMs: 4500, changeMs: 9000 });
    const places: PiecePlace[] = PIECES.map(() => ({ x: 0, y: 0, turn: 0 }));
    const view = (
        <group x={x} y={y} z={z} rotationY={Math.PI / 2 - facing} visible={isShown} owns={[...plates, ...enamels, board, slate, pin, leg, steel]}>
            <mesh geometry={leg} material={steel} castShadow={false} y={0.36} z={-0.3} rotationX={0.35} />
            <group y={BOARD_RADIUS * Math.cos(LEAN) + 0.02} z={-0.08} rotationX={-LEAN}>
                <mesh geometry={board} material={slate} castShadow={false} rotationX={Math.PI / 2} />
                <group z={0.028}>
                    {plates.map((plate, i) => (
                        <mesh geometry={plate} material={enamels[i]} castShadow={false} x={() => places[i].x} y={() => places[i].y} rotationZ={() => places[i].turn} />
                    ))}
                    {/* Each hinge is a pin through a corner of one of the two pieces that it joins */}
                    {HINGES.map(({ piece, corner }) => (
                        <mesh
                            geometry={pin}
                            material={steel}
                            castShadow={false}
                            x={() => findPinX(places[piece], corner)}
                            y={() => findPinY(places[piece], corner)}
                            z={DEPTH / 2}
                            rotationX={Math.PI / 2}
                        />
                    ))}
                </group>
            </group>
        </group>
    );
    placePieces();
    setUpdate(view, (deltaMs) => {
        if (!isShown()) return;
        cycle.update(deltaMs);
        placePieces();
    });
    return view;

    /** Works out where every piece is, from how far the hinges have swung. */
    function placePieces(): void {
        // From the triangle to the square, and then back
        const openness = cycle.from === 0 ? cycle.share : 1 - cycle.share;
        const swing = openness * Math.PI;
        const whole = openness * SQUARE_TURN;
        // The second piece only turns with the whole. The first hangs from it, and so does the third, which the last hangs from
        turnAbout(places[1], 0, 0, 0);
        turnAbout(places[0], D[0], D[1], -swing);
        turnAbout(places[2], E[0], E[1], swing);
        // The last piece swings round its hinge, and that swings round with the third piece
        const cos = Math.cos(swing);
        const sin = Math.sin(swing);
        const hingeX = E[0] + (G[0] - E[0]) * cos - (G[1] - E[1]) * sin;
        const hingeY = E[1] + (G[0] - E[0]) * sin + (G[1] - E[1]) * cos;
        places[3].turn = 2 * swing;
        places[3].x = hingeX - G[0] * Math.cos(2 * swing) + G[1] * Math.sin(2 * swing);
        places[3].y = hingeY - G[0] * Math.sin(2 * swing) - G[1] * Math.cos(2 * swing);
        // The middle of all four together stays in the middle of the board
        let middleX = 0;
        let middleY = 0;
        for (let i = 0; i < places.length; i++) {
            const { x: atX, y: atY, turn } = places[i];
            const [pieceX, pieceY, share] = MIDDLES[i];
            middleX += share * (atX + pieceX * Math.cos(turn) - pieceY * Math.sin(turn));
            middleY += share * (atY + pieceX * Math.sin(turn) + pieceY * Math.cos(turn));
        }
        const wholeCos = Math.cos(whole) * SCALE;
        const wholeSin = Math.sin(whole) * SCALE;
        for (let i = 0; i < places.length; i++) {
            const place = places[i];
            const fromX = place.x - middleX;
            const fromY = place.y - middleY;
            place.x = fromX * wholeCos - fromY * wholeSin;
            place.y = fromX * wholeSin + fromY * wholeCos;
            place.turn += whole;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Where a piece is on the board: where the triangle's left corner would be, and how far the piece has turned round that. */
interface PiecePlace {
    x: number;
    y: number;
    turn: number;
}

type Corner = readonly [x: number, y: number];

const SCALE = 0.39;
const DEPTH = 0.055;
const BOARD_RADIUS = 0.8;
/** How far the board leans back. */
const LEAN = 0.3;
const COLOURS: readonly number[] = [0xe2a32e, 0x2f8f8a, 0xd9583f, 0x3a5a9a];

// The triangle has sides 2 long, and its left corner is at the origin. Two of the cuts run from the middles of its sides, square to the third cut.
// That one is as long as a side of the square
const A: Corner = [0, 0];
const B: Corner = [1, Math.sqrt(3)];
const C: Corner = [2, 0];
const D: Corner = [0.5, Math.sqrt(3) / 2];
const E: Corner = [1.5, Math.sqrt(3) / 2];
const F: Corner = [1.5 - Math.sqrt(Math.sqrt(3) - 0.75), 0];
const G: Corner = [F[0] + 1, 0];
const FOOT_OF_D = findFoot(D);
const FOOT_OF_G = findFoot(G);
const PIECES: readonly (readonly Corner[])[] = [[A, F, FOOT_OF_D, D], [D, FOOT_OF_D, E, B], [E, FOOT_OF_G, G, C], [F, G, FOOT_OF_G]];
/** The middle of each piece, and its share of the whole area. */
const MIDDLES: readonly (readonly [x: number, y: number, share: number])[] = PIECES.map(measureMiddle);
const HINGES: readonly { readonly piece: number; readonly corner: Corner }[] = [{ piece: 1, corner: D }, { piece: 1, corner: E }, { piece: 2, corner: G }];
/** How far the whole turns on the way, so that the square stands level. */
const SQUARE_TURN = Math.PI / 2 - Math.atan2(E[1], E[0] - F[0]);

/** Returns the closest place to a corner on the cut from E to F. */
function findFoot([x, y]: Corner): Corner {
    const [alongX, alongY] = [E[0] - F[0], E[1] - F[1]];
    const share = ((x - F[0]) * alongX + (y - F[1]) * alongY) / (alongX ** 2 + alongY ** 2);
    return [F[0] + share * alongX, F[1] + share * alongY];
}

function measureMiddle(corners: readonly Corner[]): readonly [x: number, y: number, share: number] {
    let [x, y, area] = [0, 0, 0];
    corners.forEach(([fromX, fromY], i) => {
        const [toX, toY] = corners[(i + 1) % corners.length];
        const part = (fromX * toY - fromY * toX) / 2;
        area += part;
        x += (part * (fromX + toX)) / 3;
        y += (part * (fromY + toY)) / 3;
    });
    return [x / area, y / area, area / Math.sqrt(3)];
}

/** Places a piece as it is once it has turned round a point. */
function turnAbout(place: PiecePlace, x: number, y: number, turn: number): void {
    place.turn = turn;
    place.x = x - x * Math.cos(turn) + y * Math.sin(turn);
    place.y = y - x * Math.sin(turn) - y * Math.cos(turn);
}

function findPinX(place: PiecePlace, [x, y]: Corner): number {
    return place.x + SCALE * (x * Math.cos(place.turn) - y * Math.sin(place.turn));
}

function findPinY(place: PiecePlace, [x, y]: Corner): number {
    return place.y + SCALE * (x * Math.sin(place.turn) + y * Math.cos(place.turn));
}
