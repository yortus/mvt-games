/** @jsxImportSource @mvtjs/pixi-3d */

import { type BaseMaterial3D, Container3D, CubeGeometry, FlatMaterial, Material3D, PlaneGeometry } from '@pixi/3d';
import { ScreenView, setRefresh, setUpdate } from '@mvtjs/pixi-3d';
import type { Artwork, ArtworkSession } from '../artworks';
import { COLUMN_GAP, COLUMN_WIDTH, FRAME_WIDTH, type HungArtwork, MOUNT_WIDTH, PICTURE_STANDOFF } from '../data';
import { computePanelHeight, ControlsPanelView, PANEL_WIDTH } from './controls-panel-view';
import type { ControlsPanelViewModel } from './controls-panel-view-model';
import { createLabelTexture } from './label-texture';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ArtworkViewBindings {
    readonly hung: HungArtwork;
    /** The artwork, started, or undefined while it isn't loaded. This view shows its view, and destroys it once it's no longer the one here. */
    readonly session: () => ArtworkSession | undefined;
    /** Returns the controls of an artwork that has started. */
    readonly findPanel: (session: ArtworkSession) => ControlsPanelViewModel;
    /** Whether the artwork and its controls run. While they don't, their last picture stays on the wall. */
    readonly isRunning: () => boolean;
    /** Whether the visitor is close enough for a pointer to work on the picture and the controls. */
    readonly isUsable: () => boolean;
    /** Whether the visitor is taking a closer look, so that the keys work the controls. */
    readonly isInView: () => boolean;
    readonly isShown: () => boolean;
    /** Whether the light over the picture is on. */
    readonly isLit: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * An artwork on its wall: the picture, in a white mount and a dark frame,
 * with its label and its controls beside it, and a light over it. It's built
 * facing +z, and then turned to face the way it hangs. Until the artwork has
 * loaded, its frame holds a blank sheet, which the picture then fades in
 * over. A gilt frame is as wide as the mount and the dark frame together.
 *
 * In a dark gallery, the light over it goes out, and the picture shines
 * instead, with its own colour and brightness. The mount, the label and the
 * controls are dark. A polished floor shows them all upside down.
 */
export function ArtworkView({ hung, session, findPanel, isRunning, isUsable, isInView, isShown, isLit }: ArtworkViewBindings): Container3D {
    const { artwork, x, z, floor, facing, ceiling, pictureWidth, pictureHeight, middleHeight, hasColumn, isInTheDark, isReflected, isGilt, hasLight } = hung;
    const mountWidth = pictureWidth + 2 * MOUNT_WIDTH;
    const mountHeight = pictureHeight + 2 * MOUNT_WIDTH;
    const frameZ = (FRAME_DEPTH - PICTURE_STANDOFF) / 2;
    const frame = new Material3D(isGilt ? { baseColor: 0xd9a94e, roughness: 0.38, metallic: 0.45 } : { baseColor: 0x1c1b1a, roughness: 0.5 });
    const mount = new Material3D(isGilt ? { baseColor: 0xb07f34, roughness: 0.5, metallic: 0.35 } : { baseColor: isInTheDark ? 0x111116 : 0xfdfcf8, roughness: 0.95 });
    const mountPlane = new PlaneGeometry({ width: mountWidth, height: mountHeight });
    const sideBar = new CubeGeometry({ width: FRAME_WIDTH, height: mountHeight + 2 * FRAME_WIDTH, depth: PICTURE_STANDOFF + FRAME_DEPTH });
    const topBar = new CubeGeometry({ width: mountWidth, height: FRAME_WIDTH, depth: PICTURE_STANDOFF + FRAME_DEPTH });

    // The label is level with the top of the frame, and the controls with the foot of it
    const top = mountHeight / 2 + FRAME_WIDTH;
    const columnX = mountWidth / 2 + FRAME_WIDTH + COLUMN_GAP + COLUMN_WIDTH / 2;
    const sheetPlane = new PlaneGeometry({ width: pictureWidth, height: pictureHeight });
    const sheet = new FlatMaterial({ baseColor: isInTheDark ? 0x08080b : 0xfdfcf8, alphaMode: 'blend' });

    // How far below the picture its reflection is, in a floor like a mirror
    const reflectionY = -2 * middleHeight;

    // The picture and the controls of the artwork that's here now, which come and go with it
    const screens = new Container3D();
    let shownSession: ArtworkSession | undefined;
    // Presentation state: how much of the blank sheet still shows over the picture
    let blankness = 1;
    showSession();
    // One that's ready from the start doesn't fade in
    if (shownSession !== undefined) blankness = 0;

    const view = (
        <group
            x={x + Math.cos(facing) * PICTURE_STANDOFF}
            y={floor + middleHeight}
            z={z + Math.sin(facing) * PICTURE_STANDOFF}
            rotationY={Math.PI / 2 - facing}
            visible={isShown}
            owns={[frame, mount, mountPlane, sideBar, topBar, sheetPlane, sheet]}
        >
            <mesh geometry={mountPlane} material={mount} z={-0.004} castShadow={false} />
            <mesh geometry={sideBar} material={frame} x={-(mountWidth + FRAME_WIDTH) / 2} z={frameZ} castShadow={false} />
            <mesh geometry={sideBar} material={frame} x={(mountWidth + FRAME_WIDTH) / 2} z={frameZ} castShadow={false} />
            <mesh geometry={topBar} material={frame} y={(mountHeight + FRAME_WIDTH) / 2} z={frameZ} castShadow={false} />
            <mesh geometry={topBar} material={frame} y={-(mountHeight + FRAME_WIDTH) / 2} z={frameZ} castShadow={false} />
            {screens}
            <mesh
                geometry={sheetPlane}
                material={sheet}
                z={0.002}
                castShadow={false}
                visible={() => blankness > 0}
                onRefresh={() => { sheet.alpha = blankness; }}
            />
            {hasColumn ? <LabelView artwork={artwork} x={columnX} top={top} isDark={isInTheDark} reflectionY={isReflected ? reflectionY : undefined} /> : undefined}
            {isInTheDark ? <pointLight color={() => shownSession?.glow?.colour() ?? 0x000000} intensity={findGlowIntensity} range={9} radius={0.4} z={GLOW_STANDOFF} visible={isLit} /> : undefined}
            {hasLight && !isInTheDark
                ? (
                        <spotLight
                            color={0xfff1dc}
                            intensity={16}
                            range={5}
                            coneAngle={34}
                            penumbra={0.8}
                            x={PICTURE_MIDDLE.x}
                            y={ceiling - floor - middleHeight - 0.15}
                            z={1.3}
                            lookAt={PICTURE_MIDDLE}
                            visible={isLit}
                        />
                    )
                : undefined}
        </group>
    );
    // A hidden view isn't refreshed. This group never hides, so an artwork that's no longer needed is let go of even so
    const whole = <group>{view}</group>;
    setUpdate(whole, (deltaMs) => {
        if (shownSession !== undefined) blankness = Math.max(0, blankness - deltaMs / FADE_IN_MS);
    });
    setRefresh(whole, showSession);
    return whole;

    /** Shows the artwork that's here now, if it isn't the one showing, and destroys the one that was. */
    function showSession(): void {
        const next = session();
        if (next === shownSession) return;
        for (const child of screens.removeChildren()) child.destroy({ children: true });
        shownSession = next;
        blankness = 1;
        if (next === undefined) return;
        const picture = ScreenView({
            content: next.view,
            contentWidth: artwork.width,
            contentHeight: artwork.height,
            width: pictureWidth,
            height: pictureHeight,
            resolution: 2,
            antialias: true,
            hasMipmaps: true,
            // One that never moves is drawn once
            isLive: artwork.costMs > 0 && isRunning,
            isInteractive: artwork.hasUsablePicture && isUsable,
            extraBits: UNLIT_BITS,
        });
        screens.addChild(picture);
        if (isReflected) screens.addChild(<ReflectionView material={picture.material} width={pictureWidth} height={pictureHeight} x={0} y={reflectionY} z={0} />);
        if (!hasColumn) return;
        const panel = findPanel(next);
        if (panel.controls.length === 0) return;
        const contentHeight = computePanelHeight(panel.controls.length);
        const panelHeight = (contentHeight / PANEL_WIDTH) * COLUMN_WIDTH;
        const card = ScreenView({
            content: ControlsPanelView({ panel, isWorkedByKeys: isInView, isDark: isInTheDark }),
            contentWidth: PANEL_WIDTH,
            contentHeight,
            width: COLUMN_WIDTH,
            height: panelHeight,
            antialias: true,
            hasMipmaps: true,
            isLive: isRunning,
            isInteractive: isUsable,
            extraBits: UNLIT_BITS,
        });
        const cardY = -top + panelHeight / 2;
        card.position.set(columnX, cardY, ON_WALL);
        screens.addChild(card);
        if (isReflected) screens.addChild(<ReflectionView material={card.material} width={COLUMN_WIDTH} height={panelHeight} x={columnX} y={reflectionY - cardY} z={ON_WALL} />);
    }

    /** Fades in with the picture, so the room doesn't light up before it. */
    function findGlowIntensity(): number {
        return (shownSession?.glow?.brightness() ?? 0) * GLOW_INTENSITY * (1 - blankness);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const UNLIT_BITS = [UNDO_ACES_BIT];
/** How far the frame stands out past the picture. */
const FRAME_DEPTH = 0.015;
/** Just out from the wall, for the label and the controls, which hang flat on it. */
const ON_WALL = 0.012 - PICTURE_STANDOFF;
/** How far out from a picture its own light is, in a dark gallery, and how bright it is for a glow of 1. */
const GLOW_STANDOFF = 0.7;
const GLOW_INTENSITY = 6;
/** Where the light shines: the picture, and a little toward its label. */
const PICTURE_MIDDLE = { x: 0.25, y: 0, z: 0 };
/** How long a picture takes to fade in, once it's loaded. */
const FADE_IN_MS = 900;

interface LabelViewBindings {
    readonly artwork: Artwork;
    /** The label's middle, from side to side, and its top edge. */
    readonly x: number;
    readonly top: number;
    /** Whether it's a dark card with pale letters. */
    readonly isDark: boolean;
    /** How far down its reflection is, as if the origin were reflected there. Without one, nothing reflects it. */
    readonly reflectionY: number | undefined;
}

/** An artwork's label. It's drawn unlit, so its letters are as clear on a dull wall as in the sun. */
function LabelView({ artwork: { title, description, loan }, x, top, isDark, reflectionY }: LabelViewBindings): Container3D {
    const { texture, width, height } = createLabelTexture({
        title, description, width: COLUMN_WIDTH, isDark,
        underTitle: loan === undefined ? undefined : [loan.maker, loan.made],
        atFoot: loan === undefined ? undefined : `Photo: ${loan.photo}, ${loan.licence}, via ${loan.source}. ${loan.change}.`,
    });
    const plane = new PlaneGeometry({ width, height, flipV: true });
    const material = new FlatMaterial({ baseColorTexture: texture, extraBits: UNLIT_BITS });
    const y = top - height / 2;
    return (
        <group owns={[texture, plane, material]}>
            <mesh geometry={plane} material={material} x={x} y={y} z={ON_WALL} castShadow={false} />
            {reflectionY === undefined ? undefined : <ReflectionView material={material} width={width} height={height} x={x} y={reflectionY - y} z={ON_WALL} isUpsideDownAlready={true} />}
        </group>
    );
}

interface ReflectionViewBindings {
    /** The material of what's reflected, which goes on owning it. */
    readonly material: BaseMaterial3D;
    readonly width: number;
    readonly height: number;
    readonly x: number;
    readonly y: number;
    readonly z: number;
    /** Whether the material's texture is stored upside down, as a canvas is, so that it needs no turning over. Defaults to false. */
    readonly isUpsideDownAlready?: boolean;
}

/** What a polished floor shows of something flat on a wall: the same thing, upside down, as far below the floor as it is above. */
function ReflectionView({ material, width, height, x, y, z, isUpsideDownAlready = false }: ReflectionViewBindings): Container3D {
    const plane = new PlaneGeometry({ width, height, flipV: !isUpsideDownAlready });
    return <mesh geometry={plane} material={material} x={x} y={y} z={z} castShadow={false} owns={[plane]} />;
}
