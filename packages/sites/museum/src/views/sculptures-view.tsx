/** @jsxImportSource @mvtjs/pixi-3d */

import { type BaseMaterial3D, type Container3D, FlatMaterial, type Geometry3D, Material3D } from '@pixi/3d';
import { setUpdate } from '@mvtjs/pixi-3d';
import {
    ATRIUM_ARCH_ZS, ATTRACTOR_SPOT, BREATHING_SPHERE_SPOT, BRUSH_STROKE_SPOT, COLONNADE_SCULPTURE_SCALE, COLONNADE_SCULPTURE_SPOT, CUBE_FOX_SPOT, DOUBLE_PENDULUM_SPOT, findAtriumRoof, type FloorSpot, FLOWER_BED_HEIGHT, FLOWER_SPOT,
    GROWN_PYRAMID_SPOT, HINGED_SQUARE_SPOT, KLEIN_BOTTLE_SPOT, KNIGHTS_TOUR_SPOT, MATHEMATICS_ROOF_BARS_HEIGHT, MELTING_SHAPE_SPOT, MOBIUS_BAND_SPOT, PAINTED_KNOT_SPOT, PENDULUM_STAND_HEIGHT, PLINTH_HEIGHT,
    RISING_SPHERES_SPOT, type RoomId, SEED_HEAD_SPOT, SHELL_SPOT, SPONGE_SPOT, START, STRAIGHT_RODS_SPOT, TWISTING_SURFACE_SPOT, WIREFRAME_HEAD_SPOT,
} from '../data';
import { createAttractorGeometry } from './attractor-geometry';
import { createBrushStrokeGeometry } from './brush-stroke-geometry';
import { createGrownPyramidGeometry } from './grown-pyramid-geometry';
import { ImpossibleTriangleView } from './impossible-triangle-view';
import { createKleinBottleGeometry } from './klein-bottle-geometry';
import { createKnightsTourGeometry } from './knights-tour-geometry';
import { createMobiusBandGeometry } from './mobius-band-geometry';
import { BreathingSphereView, CubeFoxView, DoublePendulumView, FlowerView, HingedSquareView, MeltingShapeView, RisingSpheresView, TwistingSurfaceView } from './moving-sculptures';
import { createPaintedKnotGeometry } from './painted-knot-geometry';
import { createSeedHeadGeometry } from './seed-head-geometry';
import { createShellGeometry } from './shell-geometry';
import { createSpongeGeometry } from './sponge-geometry';
import { createStraightRodsGeometry } from './straight-rods-geometry';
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
 * The sculptures, in the atrium, along the corridors and in some of the
 * galleries. Most turn slowly, and eight change shape, which is presentation
 * state. Two on the way to Illusions stand still, since each has to be seen
 * from the right side. The block with two shadows, the row of
 * pendulums and the wave machine aren't here, since the visitor can move them
 * (`TwoShadowsView`, `PendulumRowView` and `WaveMachineView`).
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
    const isOpening = (): boolean => frameCount < 2;
    const isAtriumShown = (): boolean => isAnyRoomShown(ATRIUM);
    const isChaosShown = (): boolean => isAnyRoomShown(CHAOS_CORRIDOR);
    const isMathematicsShown = (): boolean => isAnyRoomShown(MATHEMATICS_CORRIDOR);
    const isNatureShown = (): boolean => isAnyRoomShown(NATURE_CORRIDOR);
    const isLogicShown = (): boolean => isAnyRoomShown(LOGIC_CORRIDOR);
    const isPaintingShown = (): boolean => isAnyRoomShown(PAINTING_CORRIDOR);
    const isPaintingGalleryShown = (): boolean => isAnyRoomShown(PAINTING_GALLERY);
    const isSeeingShown = (): boolean => isAnyRoomShown(ILLUSIONS_CORRIDOR);
    const isFilmShown = (): boolean => isAnyRoomShown(FILM_CORRIDOR);
    const isPixelsShown = (): boolean => isAnyRoomShown(PIXELS_CORRIDOR);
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
            <SculptureView geometry={stroke} material={enamel} spot={BRUSH_STROKE_SPOT} turn={turnLeft} isShown={isPaintingGalleryShown} />
            {/* Lines that shine, on a head as dark as a screen that's switched off */}
            <SculptureView geometry={head.lines} material={phosphor} spot={WIREFRAME_HEAD_SPOT} turn={turnHead} isShown={isFilmShown} />
            <SculptureView geometry={head.surface} material={blackGlass} spot={WIREFRAME_HEAD_SPOT} turn={turnHead} isShown={isFilmShown} />
            <ImpossibleTriangleView isShown={isSeeingShown} />
            {/* At the end of the colonnade, where it looks as large as any other */}
            <mesh
                geometry={rods}
                material={metal}
                castShadow={false}
                x={COLONNADE_SCULPTURE_SPOT.x}
                y={COLONNADE_SCULPTURE_SPOT.floor + PLINTH_HEIGHT * COLONNADE_SCULPTURE_SCALE}
                z={COLONNADE_SCULPTURE_SPOT.z}
                scale={COLONNADE_SCULPTURE_SCALE}
                visible={isSeeingShown}
            />
            <RisingSpheresView x={RISING_SPHERES_SPOT.x} z={RISING_SPHERES_SPOT.z} middleY={5.3} findRoof={findAtriumRoof} archZs={ATRIUM_ARCH_ZS} isShown={isAtriumShown} />
            <MeltingShapeView x={MELTING_SHAPE_SPOT.x} y={MELTING_SHAPE_SPOT.floor + PLINTH_HEIGHT} z={MELTING_SHAPE_SPOT.z} isShown={isAtriumShown} />
            <DoublePendulumView x={DOUBLE_PENDULUM_SPOT.x} y={DOUBLE_PENDULUM_SPOT.floor + PENDULUM_STAND_HEIGHT} z={DOUBLE_PENDULUM_SPOT.z} isShown={() => isAnyRoomShown(CHAOS_GALLERY)} />
            <TwistingSurfaceView x={TWISTING_SURFACE_SPOT.x} y={TWISTING_SURFACE_SPOT.floor + PLINTH_HEIGHT} z={TWISTING_SURFACE_SPOT.z} isShown={isMathematicsShown} />
            <BreathingSphereView x={BREATHING_SPHERE_SPOT.x} y={BREATHING_SPHERE_SPOT.floor + 3.4} z={BREATHING_SPHERE_SPOT.z} cableTop={MATHEMATICS_ROOF_BARS_HEIGHT} isShown={() => isAnyRoomShown(MATHEMATICS_GALLERY)} />
            <HingedSquareView x={HINGED_SQUARE_SPOT.x} y={HINGED_SQUARE_SPOT.floor + PLINTH_HEIGHT} z={HINGED_SQUARE_SPOT.z} facing={1.15 * Math.PI} isShown={isLogicShown} />
            <FlowerView x={FLOWER_SPOT.x} y={FLOWER_SPOT.floor + FLOWER_BED_HEIGHT} z={FLOWER_SPOT.z} isShown={() => isAnyRoomShown(NATURE_GALLERY)} />
            {/* Its shader is its own as well, so it's a speck in front of the visitor at first, as the shell is */}
            <group
                x={() => (isOpening() ? START.x : CUBE_FOX_SPOT.x)}
                y={() => (isOpening() ? START.floor + 1 : CUBE_FOX_SPOT.floor + PLINTH_HEIGHT)}
                z={() => (isOpening() ? START.z - 2 : CUBE_FOX_SPOT.z)}
                scale={() => (isOpening() ? 0.001 : 1)}
            >
                <CubeFoxView x={0} y={0} z={0} isShown={() => isOpening() || isPixelsShown()} />
            </group>
            {/* The shell and the brush stroke need a shader for colours on both sides, which takes a third of a second to compile. A speck in front of the visitor has it compiled in the first frame, while the page still says that the museum is opening. */}
            <mesh geometry={shell} material={pearl} castShadow={false} x={START.x} y={START.floor + 1} z={START.z - 2} scale={0.001} visible={isOpening} />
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
const CHAOS_GALLERY: readonly RoomId[] = ['chaos-gallery'];
const MATHEMATICS_GALLERY: readonly RoomId[] = ['mathematics-gallery'];
const NATURE_GALLERY: readonly RoomId[] = ['nature-gallery'];
const PAINTING_GALLERY: readonly RoomId[] = ['painting-gallery'];
const FILM_CORRIDOR: readonly RoomId[] = ['film-corridor'];
const ILLUSIONS_CORRIDOR: readonly RoomId[] = ['illusions-corridor'];
const PIXELS_CORRIDOR: readonly RoomId[] = ['pixels-corridor'];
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
