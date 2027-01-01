/** @jsxImportSource @mvtjs/pixi-3d */

import { Box, type Container3D, Vector3 } from '@pixi/3d';
import type { ValueOrGetter } from '@mvtjs/pixi-3d';
import { setUpdate } from '@mvtjs/pixi-3d';
import { WalkerCameraView } from '@mvtjs/site-kit/showcase';
import type { PlayRect } from '@mvtjs/game-kit/entry-types';
import type { ArtworkSession } from '../artworks';
import { EXHIBITS, EYE_HEIGHT, FIELD_OF_VIEW, HUNG_ARTWORKS, type HungArtwork, NIGHT_SKY, ROOM_PLANS, type RoomId, TWO_SHADOWS_LAMP_ROOMS } from '../data';
import type { LinkPlace, LinkState, MuseumModel } from '../models';
import { ArtworkView } from './artwork-view';
import { createBuildPacer } from './build-pacer';
import { BuildingView } from './building-view';
import type { ControlsPanelViewModel } from './controls-panel-view-model';
import { GardenView } from './garden-view';
import { createLinkPlates } from './link-plate-view';
import { NightSkyView } from './night-sky-view';
import { PendulumRowView } from './pendulum-row-view';
import { PlantsView } from './plants-view';
import { SculptureLabelsView } from './sculpture-labels-view';
import { SculpturesView } from './sculptures-view';
import { SignsView } from './signs-view';
import { TwoShadowsView } from './two-shadows-view';
import { ViewpointsView } from './viewpoints-view';
import { WaveMachineView } from './wave-machine-view';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MuseumSceneViewBindings {
    readonly model: MuseumModel;
    /** Returns the artwork at `index` in the museum's list, started, or undefined while it isn't loaded. */
    readonly sessionAt: (index: number) => ArtworkSession | undefined;
    /** The building's soft shade, if it's worked out already. */
    readonly buildingShades?: Uint8Array;
    /** What has become of the link to a place in the museum. */
    readonly linkStateOf: (place: LinkPlace) => LinkState;
    /** The visitor pressed the plate that copies the link to a place. */
    readonly onLinkPressed: (place: LinkPlace) => void;
    /** Returns the controls of an artwork that has started. */
    readonly findPanel: (session: ArtworkSession) => ControlsPanelViewModel;
    /** The part of the view that an artwork fills as the visitor steps up to it, in the view's pixels. The artwork keeps its shape, in the middle of it. */
    readonly artworkRect: () => PlayRect;
    readonly viewWidth: ValueOrGetter<number>;
    readonly viewHeight: number;
    /** Whether the scene is being drawn. It isn't until its shaders are ready. */
    readonly isDrawn: () => boolean;
    /** The most labels, signs and pictures to make in a frame, once the museum is open. */
    readonly buildsPerFrame: number;
    /** How many pixels to draw a picture with for each of the view's pixels that it covers. */
    readonly pixelRatio: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The museum in 3D, seen through the visitor's eyes. Only the rooms that the visitor could see are shown. */
export function MuseumSceneView({ model, sessionAt, buildingShades, linkStateOf, onLinkPressed, findPanel, artworkRect, viewWidth, viewHeight, isDrawn, buildsPerFrame, pixelRatio }: MuseumSceneViewBindings): Container3D {
    // Presentation state. The sun's shadow is drawn once, from the first frames, and every room must be there to cast it
    let framesSeen = 0;
    const isAnyRoomShown = (rooms: readonly RoomId[]): boolean => framesSeen < FRAMES_TO_CAST_SHADOW || model.isAnyRoomVisible(rooms);
    // The lights are on only where the visitor could see, even in those first frames: PixiJS 3D draws at most 32 lights, and the museum has more
    const isAnyRoomLit = (rooms: readonly RoomId[]): boolean => model.isAnyRoomVisible(rooms);
    const plates = createLinkPlates();
    const pacer = createBuildPacer(buildsPerFrame);
    // What's in the visitor's own room is there as the museum opens, and the rest comes a little at a time
    const canMake = (rooms: readonly RoomId[]): boolean => model.isAnyRoomVisible(rooms) && ((framesSeen === 0 && rooms.includes(model.room)) || pacer.takeTurn());

    const view = (
        <group owns={plates.resources}>
            <WalkerCameraView
                x={() => model.visitorX}
                z={() => model.visitorZ}
                heading={() => model.visitorHeading}
                pitch={() => model.visitorPitch}
                eyeHeight={() => model.visitorFloor + EYE_HEIGHT}
                screenInPlay={() => model.artworkInView?.area}
                rectInPlay={frameArtworkInView}
                lean={() => model.lean}
                clearance={ROOM_IN_FRONT}
                viewWidth={viewWidth}
                viewHeight={viewHeight}
                fieldOfView={FIELD_OF_VIEW}
                far={160}
            />
            <directionalLight color={0xfff0d6} intensity={() => 4.6 * model.daylight} castShadow={true} shadow={SUN_SHADOW} x={SUN.x} y={SUN.y} z={SUN.z} lookAt={ORIGIN} />
            {/* A soft light from the window's side, so the faces of a step, and the walls of a room, are each a different shade */}
            <directionalLight color={0xe4eeff} intensity={() => 0.8 * model.daylight ** 2} x={-7} y={6} z={-9} lookAt={ORIGIN} />
            {ROOM_PLANS.flatMap(({ room, lamps }) => {
                const rooms = [room.id];
                return lamps.map((lamp) => (
                    <pointLight
                        color={lamp.colour ?? 0xfff1dc}
                        intensity={lamp.intensity}
                        range={lamp.range}
                        x={lamp.x}
                        y={lamp.y}
                        z={lamp.z}
                        visible={() => isAnyRoomLit(rooms)}
                    />
                ));
            })}
            <BuildingView shades={buildingShades} isAnyRoomShown={isAnyRoomShown} />
            <NightSkyView sky={NIGHT_SKY} isShown={() => isAnyRoomShown(NIGHT_ROOM)} />
            <SignsView isAnyRoomShown={isAnyRoomShown} canMake={canMake} plates={plates} linkStateOf={linkStateOf} isInReach={model.isInReach} onLinkPressed={onLinkPressed} />
            <ViewpointsView isAnyRoomShown={isAnyRoomShown} />
            <PlantsView isAnyRoomShown={isAnyRoomShown} />
            <SculpturesView isAnyRoomShown={isAnyRoomShown} />
            <TwoShadowsView
                turn={() => model.turntable.turn}
                isUsable={() => model.isTurntableInReach}
                isShown={() => isAnyRoomShown(ILLUSIONS_CORRIDOR)}
                // PixiJS 3D draws the sun's shadow afresh when the first other light with one comes on, with only what's shown then to cast it. So this one is on from the start, for as long as every room is there
                isLit={() => framesSeen < FRAMES_TO_CAST_SHADOW || TWO_SHADOWS_LAMP_ROOMS.includes(model.room)}
                onHeldChanged={(isHeld) => { model.turntable.isHeld = isHeld; }}
                onTurned={model.turntable.turnBy}
            />
            <PendulumRowView
                angles={model.pendulumRow.angles}
                isUsable={() => model.isPendulumRowInReach}
                isShown={() => isAnyRoomShown(SOUND_CORRIDOR)}
                onPressed={model.pendulumRow.startAgain}
            />
            <WaveMachineView
                angles={model.waveMachine.angles}
                isUsable={() => model.isWaveMachineInReach}
                isShown={() => isAnyRoomShown(MACHINES_CORRIDOR)}
                onRodHeld={model.waveMachine.hold}
                onTipped={model.waveMachine.tipBy}
                onLetGo={model.waveMachine.letGo}
            />
            <SculptureLabelsView isAnyRoomShown={isAnyRoomShown} canMake={canMake} />
            {HUNG_ARTWORKS.map((hung, index) => {
                const rooms = [hung.room];
                return (
                    <ArtworkView
                        hung={hung}
                        session={() => sessionAt(index)}
                        findPanel={findPanel}
                        isRunning={() => model.isRunning(index)}
                        minFrameMs={() => model.minFrameMs(index)}
                        pixelsPerMetre={() => measurePixelsPerMetre(hung)}
                        isUsable={() => model.isUsable(index)}
                        isInView={() => model.mode === 'viewing' && model.artworkInView === hung}
                        isShown={() => isAnyRoomShown(rooms)}
                        canMake={() => canMake(rooms)}
                        plates={EXHIBITS.includes(hung) ? plates : undefined}
                        linkState={() => linkStateOf(hung)}
                        onLinkPressed={() => onLinkPressed(hung)}
                        isLit={() => isAnyRoomLit(rooms) && !model.isFarRoom(hung.room)}
                    />
                );
            })}
            <GardenView />
        </group>
    );
    setUpdate(view, () => {
        pacer.startFrame();
        if (isDrawn() && framesSeen < FRAMES_TO_CAST_SHADOW) framesSeen++;
    });
    return view;

    /** Returns how many of the screen's pixels a metre of an artwork covers, from where the visitor is, or as they step up to it. */
    function measurePixelsPerMetre(hung: HungArtwork): number {
        const { area } = hung;
        if (model.artworkInView === hung) {
            const rect = artworkRect();
            return Math.min(rect.width / area.width, rect.height / area.height) * pixelRatio();
        }
        const distance = Math.hypot(area.x - model.visitorX, area.y - EYE_HEIGHT - model.visitorFloor, area.z - model.visitorZ);
        return (viewHeight * pixelRatio()) / (VIEW_HEIGHT_AT_A_METRE * Math.max(0.5, distance));
    }

    /** Returns where the artwork in view goes: as big as fits in the part of the view that's for it. */
    function frameArtworkInView(): PlayRect | undefined {
        const area = model.artworkInView?.area;
        if (area === undefined) return undefined;
        const rect = artworkRect();
        const scale = Math.min(rect.width / area.width, rect.height / area.height);
        const width = area.width * scale;
        const height = area.height * scale;
        return { x: rect.x + (rect.width - width) / 2, y: rect.y + (rect.height - height) / 2, width, height };
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const NIGHT_ROOM: readonly RoomId[] = ['night-room'];
const ILLUSIONS_CORRIDOR: readonly RoomId[] = ['illusions-corridor'];
const SOUND_CORRIDOR: readonly RoomId[] = ['sound-corridor'];
const MACHINES_CORRIDOR: readonly RoomId[] = ['machines-corridor'];
const ORIGIN = { x: 0, y: 0, z: 0 };
/** The sun is high in the north, a little to the east, so it shines through the tall window and down the stairs. */
const SUN = { x: 9, y: 24, z: -21 };
/** Down past the lower floor, since the sun shines on anything outside the shadow's bounds. */
const SUN_SHADOW = { bounds: new Box(new Vector3(-34, -5.5, -29), new Vector3(34, 14, 30)), update: 'manual', normalBias: 0.03 } as const;
const FRAMES_TO_CAST_SHADOW = 3;
/** How much room there is in front of every artwork, in metres, in the narrowest corridor. */
const ROOM_IN_FRONT = 2.6;
/** How much of a wall the view shows from a metre away, from top to bottom. */
const VIEW_HEIGHT_AT_A_METRE = 2 * Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
