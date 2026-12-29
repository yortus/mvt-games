/** @jsxImportSource @mvtjs/pixi-3d */

import { type BaseMaterial3D, type Container3D, FlatMaterial, type Geometry3D, Material3D } from '@pixi/3d';
import { setUpdate } from '@mvtjs/pixi-3d';
import {
    ATTRACTOR_SPOT, BRUSH_STROKE_SPOT, type FloorSpot, GROWN_PYRAMID_SPOT, KLEIN_BOTTLE_SPOT, KNIGHTS_TOUR_SPOT, MOBIUS_BAND_SPOT, PAINTED_KNOT_SPOT, PLINTH_HEIGHT, type RoomId, SEED_HEAD_SPOT, SHELL_SPOT, SPONGE_SPOT,
    START, STRAIGHT_RODS_SPOT, WIREFRAME_HEAD_SPOT,
} from '../data';
import { createAttractorGeometry } from './attractor-geometry';
import { createBrushStrokeGeometry } from './brush-stroke-geometry';
import { createGrownPyramidGeometry } from './grown-pyramid-geometry';
import { ImpossibleTriangleView } from './impossible-triangle-view';
import { createKleinBottleGeometry } from './klein-bottle-geometry';
import { createKnightsTourGeometry } from './knights-tour-geometry';
import { createMobiusBandGeometry } from './mobius-band-geometry';
import { createPaintedKnotGeometry } from './painted-knot-geometry';
import { createSeedHeadGeometry } from './seed-head-geometry';
import { createShellGeometry } from './shell-geometry';
import { createSpongeGeometry } from './sponge-geometry';
import { createStraightRodsGeometry } from './straight-rods-geometry';
import { TwoShadowsView } from './two-shadows-view';
import { UNDO_ACES_BIT } from './undo-aces-bit';
import { createWireframeHead } from './wireframe-head-geometry';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SculpturesViewBindings {
    /** Whether any of `rooms` is shown. */
    readonly isAnyRoomShown: (rooms: readonly RoomId[]) => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The sculptures: a glass Klein bottle on the landing, two on the way to most
 * of the galleries, and one on the way to Film. They turn slowly, which is
 * presentation state. The two on the way to Seeing stand still, since each
 * has to be seen from the right side.
 */
export function SculpturesView({ isAnyRoomShown }: SculpturesViewBindings): Container3D {
    const bottle = createKleinBottleGeometry();
    const glass = new Material3D({ baseColor: 0x8fd0cf, roughness: 0.06, alpha: 0.42, alphaMode: 'blend', doubleSided: true });
    const sponge = createSpongeGeometry();
    const clay = new Material3D({ baseColor: 0xd9775a, roughness: 0.85, vertexColors: true });
    const attractor = createAttractorGeometry();
    const bronze = new Material3D({ baseColor: 0xb77a45, roughness: 0.32, metallic: 0.55 });
    const band = createMobiusBandGeometry();
    const enamel = new Material3D({ baseColor: 0xffffff, roughness: 0.28, vertexColors: true });
    const rods = createStraightRodsGeometry();
    const metal = new Material3D({ baseColor: 0xffffff, roughness: 0.34, metallic: 0.4, vertexColors: true });
    const seedHead = createSeedHeadGeometry();
    const husk = new Material3D({ baseColor: 0xffffff, roughness: 0.6, vertexColors: true });
    const shell = createShellGeometry();
    const pearl = new Material3D({ baseColor: 0xffffff, roughness: 0.3, vertexColors: true, doubleSided: true });
    const pyramid = createGrownPyramidGeometry();
    const lacquer = new Material3D({ baseColor: 0xffffff, roughness: 0.42, vertexColors: true });
    const tour = createKnightsTourGeometry();
    const knot = createPaintedKnotGeometry();
    const stroke = createBrushStrokeGeometry();
    const head = createWireframeHead();
    const phosphor = new FlatMaterial({ baseColor: 0x7dffb4, extraBits: [UNDO_ACES_BIT] });
    const blackGlass = new Material3D({ baseColor: 0x050d0a, roughness: 0.35 });
    let turn = 0;
    // Presentation state: how many frames have gone by, up to 2
    let frameCount = 0;
    const turnLeft = (): number => turn;
    const turnRight = (): number => -turn;
    // It starts by facing the visitor who comes along the corridor
    const turnHead = (): number => turn - Math.PI / 2;
    const isAtriumShown = (): boolean => isAnyRoomShown(ATRIUM);
    const isChaosShown = (): boolean => isAnyRoomShown(CHAOS_CORRIDOR);
    const isMathematicsShown = (): boolean => isAnyRoomShown(MATHEMATICS_CORRIDOR);
    const isNatureShown = (): boolean => isAnyRoomShown(NATURE_CORRIDOR);
    const isLogicShown = (): boolean => isAnyRoomShown(LOGIC_CORRIDOR);
    const isPaintingShown = (): boolean => isAnyRoomShown(PAINTING_CORRIDOR);
    const isSeeingShown = (): boolean => isAnyRoomShown(SEEING_CORRIDOR);
    const isFilmShown = (): boolean => isAnyRoomShown(FILM_CORRIDOR);
    const view = (
        <group owns={[bottle, glass, sponge, clay, attractor, bronze, band, enamel, rods, metal, seedHead, husk, shell, pearl, pyramid, lacquer, tour, knot, stroke, head.lines, head.surface, phosphor, blackGlass]}>
            <SculptureView geometry={bottle} material={glass} spot={KLEIN_BOTTLE_SPOT} turn={turnLeft} isShown={isAtriumShown} />
            <SculptureView geometry={sponge} material={clay} spot={SPONGE_SPOT} turn={turnRight} isShown={isChaosShown} />
            <SculptureView geometry={attractor} material={bronze} spot={ATTRACTOR_SPOT} turn={turnRight} isShown={isChaosShown} />
            <SculptureView geometry={rods} material={metal} spot={STRAIGHT_RODS_SPOT} turn={turnLeft} isShown={isMathematicsShown} />
            <SculptureView geometry={band} material={enamel} spot={MOBIUS_BAND_SPOT} turn={turnLeft} isShown={isMathematicsShown} />
            <SculptureView geometry={seedHead} material={husk} spot={SEED_HEAD_SPOT} turn={turnRight} isShown={isNatureShown} />
            <SculptureView geometry={shell} material={pearl} spot={SHELL_SPOT} turn={turnLeft} isShown={isNatureShown} />
            <SculptureView geometry={pyramid} material={lacquer} spot={GROWN_PYRAMID_SPOT} turn={turnLeft} isShown={isLogicShown} />
            <SculptureView geometry={tour} material={lacquer} spot={KNIGHTS_TOUR_SPOT} turn={turnRight} isShown={isLogicShown} />
            <SculptureView geometry={knot} material={enamel} spot={PAINTED_KNOT_SPOT} turn={turnRight} isShown={isPaintingShown} />
            <SculptureView geometry={stroke} material={enamel} spot={BRUSH_STROKE_SPOT} turn={turnLeft} isShown={isPaintingShown} />
            {/* Lines that shine, on a head as dark as a screen that's switched off */}
            <SculptureView geometry={head.lines} material={phosphor} spot={WIREFRAME_HEAD_SPOT} turn={turnHead} isShown={isFilmShown} />
            <SculptureView geometry={head.surface} material={blackGlass} spot={WIREFRAME_HEAD_SPOT} turn={turnHead} isShown={isFilmShown} />
            <ImpossibleTriangleView isShown={isSeeingShown} />
            <TwoShadowsView isShown={isSeeingShown} />
            {/* The shell and the brush stroke need a shader for colours on both sides, which takes a third of a second to compile. A speck in front of the visitor has it compiled in the first frame, while the page still says that the museum is opening. */}
            <mesh geometry={shell} material={pearl} castShadow={false} x={START.x} y={START.floor + 1} z={START.z - 2} scale={0.001} visible={() => frameCount < 2} />
        </group>
    );
    setUpdate(view, (deltaMs) => {
        if (frameCount < 2) frameCount++;
        turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const ATRIUM: readonly RoomId[] = ['atrium'];
const CHAOS_CORRIDOR: readonly RoomId[] = ['chaos-corridor'];
const MATHEMATICS_CORRIDOR: readonly RoomId[] = ['mathematics-corridor'];
const NATURE_CORRIDOR: readonly RoomId[] = ['nature-corridor'];
const LOGIC_CORRIDOR: readonly RoomId[] = ['logic-corridor'];
const PAINTING_CORRIDOR: readonly RoomId[] = ['painting-corridor'];
const FILM_CORRIDOR: readonly RoomId[] = ['film-corridor'];
const SEEING_CORRIDOR: readonly RoomId[] = ['seeing-corridor'];
const TURN_MS = 45_000;

interface SculptureViewBindings {
    readonly geometry: Geometry3D;
    readonly material: BaseMaterial3D;
    readonly spot: FloorSpot;
    readonly turn: () => number;
    readonly isShown: () => boolean;
}

/** A sculpture, standing on the plinth at its spot. */
function SculptureView({ geometry, material, spot, turn, isShown }: SculptureViewBindings): Container3D {
    return <mesh geometry={geometry} material={material} castShadow={false} x={spot.x} y={spot.floor + PLINTH_HEIGHT} z={spot.z} rotationY={turn} visible={isShown} />;
}
