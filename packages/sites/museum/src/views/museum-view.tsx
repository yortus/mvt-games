/** @jsxImportSource @mvtjs/pixi */

import type { Container, GlProgram, Graphics } from 'pixi.js';
import { isHandheldDevice, isTouchDevice } from '@mvtjs/game-kit/device';
import { type ArcadeControls, type ControlTable, type Gamepads, listenToControls } from '@mvtjs/game-kit/input';
import type { PlayRect } from '@mvtjs/game-kit/entry-types';
import { ArcadeControlsInputView } from '@mvtjs/game-kit/input/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { MusicChip, SfxChip } from '@mvtjs/game-kit/sound';
import { Scene3DView } from '@mvtjs/pixi-3d';
import { LookDragView, type MouseCapture } from '@mvtjs/site-kit/showcase';
import type { ArtworkSession } from '../artworks';
import { FIELD_OF_VIEW, type HungArtwork } from '../data';
import type { LinkCopier, MuseumModel } from '../models';
import { type ControlsPanelViewModel, createControlsPanelViewModel } from './controls-panel-view-model';
import { FootstepAudioView } from './footstep-audio-view';
import { HelpView } from './help-view';
import { LINK_PLATE_GAP, LINK_PLATE_HEIGHT } from './link-plate-view';
import { MuseumSceneView } from './museum-scene-view';
import { PendulumRowAudioView } from './pendulum-row-audio-view';
import { RoomAudioView } from './room-audio-view';
import { createSharpnessViewModel } from './sharpness-view-model';
import { createTapOrHoldViewModel } from './tap-or-hold-view-model';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MuseumViewBindings {
    readonly model: MuseumModel;
    /**
     * Returns the artwork at `index` in the museum's list, started, or
     * undefined while it isn't loaded. The view shows its view, and destroys
     * it once another is there, or none.
     */
    readonly sessionAt: (index: number) => ArtworkSession | undefined;
    /** The building's soft shade, if it's worked out already. */
    readonly buildingShades?: Uint8Array;
    /** Copies the links to the exhibits and the galleries, and says what has become of them. */
    readonly linkCopier: Pick<LinkCopier, 'stateOf' | 'copy'>;
    /** Compiles the scene's shaders in the background, and returns a function that checks whether they're ready. The scene is drawn once they are. Without it, each one is compiled as it's first drawn. */
    readonly prepareShaders?: (programs: readonly GlProgram[]) => () => boolean;
    /** The most labels, signs and pictures to make in a frame, once the museum is open. Without it, the view makes all that the visitor could see at once. */
    readonly buildsPerFrame?: number;
    /** The chip that the rooms' songs play on, and the one that the footsteps and the sculptures play on. */
    readonly music: MusicChip<'audio90'>;
    readonly sfx: SfxChip<'audio90'>;
    readonly controls: ArcadeControls;
    /** The page's gamepads, for the controls that the arcade controls leave out, such as the closer look. Without them, only the keys work. */
    readonly gamepads?: Pick<Gamepads, 'listen'>;
    /** The page's overlay over the view, which says where the view is on the page. Without it, a captured mouse doesn't look round. */
    readonly overlay?: HTMLElement;
    /** Captures the mouse as the visitor clicks, so that moving it looks round. */
    readonly mouseCapture: MouseCapture;
    /** How wide the view is, in pixels, which changes to fit the page. */
    readonly viewWidth: () => number;
    /** How many of the canvas's own pixels one of the view's pixels covers, along each side. */
    readonly pixelRatio: () => number;
    /** How many of the page's pixels one of the view's pixels covers, along each side. */
    readonly pageScale: () => number;
}

/** The play area the museum is designed around, in pixels. It keeps the height, and fits its width to the page. */
export const SCREEN_WIDTH = 960;
export const SCREEN_HEIGHT = 540;

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The whole museum: the 3D scene, its sounds, a little help in the corner, and the controls. */
export function MuseumView({ model, sessionAt, buildingShades, linkCopier, prepareShaders, buildsPerFrame = Infinity, music, sfx, controls, gamepads, overlay, mouseCapture, viewWidth, pixelRatio, pageScale }: MuseumViewBindings): Container {
    // The daylight that comes from all round, which PixiJS 3D reads each frame. It dims on the way to a dark gallery
    const daylight = { ...DAYLIGHT, intensity: 1 };
    const hasTouchPad = isTouchDevice();
    const isHandheld = isHandheldDevice();
    // Presentation state: which control the visitor is at, for each artwork that has started
    const panels = new WeakMap<ArtworkSession, ControlsPanelViewModel>();
    let hasUsedControls = false;
    // Presentation state: whether the visitor last looked round by dragging, so they don't need telling to click
    let isDragging = false;
    // Held, it brings out the visitor's hand, to use the artworks with the mouse. Tapped, it takes a closer look
    const handKey = createTapOrHoldViewModel({ onTapped: model.stepUp });
    const stopListeners = [
        listenToControls({
            controls: CONTROLS,
            gamepads,
            isActive: () => true,
            held: { sprint: (isHeld) => { model.isSprinting = isHeld; } },
        }),
        listenToControls({
            controls: CONTROLS,
            gamepads,
            isActive: () => model.mode === 'walking',
            pressed: { stepUp: model.stepUp },
            held: { hand: handKey.setHeld },
        }),
        listenToControls({
            controls: CONTROLS,
            gamepads,
            isActive: () => model.mode === 'viewing',
            pressed: { stepBack: model.stepBack, press: () => findPanelInView()?.press() },
            repeating: {
                previous: () => findPanelInView()?.moveBy(-1),
                next: () => findPanelInView()?.moveBy(1),
                less: () => findPanelInView()?.changeBy(-1),
                more: () => findPanelInView()?.changeBy(1),
            },
        }),
    ];
    // Presentation state: whether the mouse was captured before the visitor stepped up to an artwork, where they need the cursor
    let wasMouseCaptured = false;
    const freeMouseWhenVisitorStepsUp = createReaction({
        watch: isUpClose,
        react: (isNowUpClose) => {
            if (isNowUpClose) {
                wasMouseCaptured = mouseCapture.isCaptured;
                mouseCapture.stop();
            }
            else if (wasMouseCaptured) mouseCapture.restart();
        },
    });
    // Presentation state: whether the scene is drawn yet, which waits for its shaders
    let isSceneReady = prepareShaders === undefined;
    const sharpness = createSharpnessViewModel();
    // A picture drawn with more pixels than it covers has smoother edges. A phone's pixels are too small for that to show
    const picturePixels = isHandheld ? 1 : 1.5;
    // Presentation state: how white the view still is, after the map has taken the visitor somewhere
    let whiteness = 0;
    const whitenViewWhenVisitorIsTakenSomewhere = createReaction({
        watch: () => model.journeyCount,
        when: increased,
        react: () => { whiteness = 1; },
    });
    return (
        <container onUpdate={updateView} onRefresh={refreshView} onDestroyed={() => stopListeners.forEach((stop) => stop())}>
            <ArcadeControlsInputView
                controls={controls}
                onXDirectionChanged={(direction) => { model.strafing = direction; }}
                onYDirectionChanged={(direction) => { model.walking = WALKING[direction]; }}
            />
            {/* The 3D scene is built by another JSX runtime, so it's a call, not a tag */}
            <LookDragView
                scene={(
                    <Scene3DView
                        scene={MuseumSceneView({ model, sessionAt, buildingShades, linkStateOf: linkCopier.stateOf, onLinkPressed: (place) => void linkCopier.copy(place), findPanel, artworkRect, viewWidth, viewHeight: SCREEN_HEIGHT, isDrawn: () => isSceneReady, buildsPerFrame, pixelRatio: () => pixelRatio() * sharpness.share * picturePixels })}
                        width={viewWidth}
                        height={SCREEN_HEIGHT}
                        background={SKY}
                        environment={daylight}
                        toneMapping="aces"
                        prepareShaders={prepareShaders && startPreparingShaders}
                        shadowQuality={isHandheld ? 'high' : 'ultra'}
                        resolution={() => (sharpness.share === 1 ? 'inherit' : pixelRatio() * sharpness.share)}
                    />
                )}
                width={viewWidth}
                height={SCREEN_HEIGHT}
                radiansPerPixel={() => TURN_PER_DRAG * (isHandheld ? HANDHELD_TURN : 1) / Math.min(viewWidth(), SCREEN_HEIGHT)}
                onTurned={turnBy}
                onTilted={model.tiltBy}
                overlay={overlay}
                canLook={() => model.mode === 'walking'}
                mouseCapture={mouseCapture}
                isHandOut={() => handKey.isHeld || isUpClose()}
                pressesAhead={true}
                onHandUsed={handKey.use}
            />
            <graphics ref={drawWhite} scaleX={viewWidth} scaleY={SCREEN_HEIGHT} alpha={() => whiteness} visible={() => whiteness > 0} />
            <RoomAudioView music={music} room={() => model.room} />
            <FootstepAudioView
                sfx={sfx}
                footstepCount={() => model.footstepCount}
                footstepFloor={() => model.footstepFloor}
            />
            <PendulumRowAudioView
                sfx={sfx}
                noteCounts={model.pendulumRow.noteCounts}
                room={() => model.room}
                visitorX={() => model.visitorX}
                visitorZ={() => model.visitorZ}
                heading={() => model.visitorHeading}
            />
            <HelpView help={findHelpToShow} viewWidth={viewWidth} viewHeight={SCREEN_HEIGHT} pageScale={pageScale} hasTouchPad={hasTouchPad} />
        </container>
    );

    function startPreparingShaders(programs: readonly GlProgram[]): () => boolean {
        const areReady = prepareShaders?.(programs);
        return () => {
            isSceneReady = areReady?.() ?? true;
            return isSceneReady;
        };
    }

    function findPanelInView(): ControlsPanelViewModel | undefined {
        const session = model.artworkInView === undefined ? undefined : sessionAt(model.artworkInView.index);
        return session === undefined ? undefined : findPanel(session);
    }

    function findPanel(session: ArtworkSession): ControlsPanelViewModel {
        let panel = panels.get(session);
        if (panel === undefined) {
            panel = createControlsPanelViewModel(session.controls);
            panels.set(session, panel);
        }
        return panel;
    }

    function updateView(deltaMs: number): void {
        handKey.update(deltaMs);
        sharpness.update(deltaMs);
        whiteness = Math.max(0, whiteness - deltaMs / WHITE_MS);
    }

    function refreshView(): void {
        daylight.intensity = Math.max(STARLIGHT, model.daylight ** 2);
        freeMouseWhenVisitorStepsUp();
        whitenViewWhenVisitorIsTakenSomewhere();
        rememberWhetherControlsAreUsed();
    }

    /** The view, less a strip along its top for the page's buttons, and one for the touch pad: down its side, or along the bottom of a phone that's held upright. */
    function artworkRect(): PlayRect {
        const isPadBelow = hasTouchPad && isUpright();
        const left = hasTouchPad && !isPadBelow ? PAD_WIDTH : MARGIN;
        const bottom = isPadBelow ? PAD_HEIGHT : MARGIN;
        const top = isHandheld ? HANDHELD_BUTTONS_HEIGHT : BUTTONS_HEIGHT;
        const height = SCREEN_HEIGHT - top - bottom;
        return { x: left, y: top, width: viewWidth() - left - MARGIN, height: height * findShareAbovePlate() };
    }

    /** How much of the height is for the artwork, above the plate on the wall under it. */
    function findShareAbovePlate(): number {
        const hung = model.artworkInView;
        return hung?.hasColumn === true ? hung.area.height / (hung.area.height + LINK_PLATE_GAP + LINK_PLATE_HEIGHT) : 1;
    }

    function isUpright(): boolean {
        return viewWidth() < SCREEN_HEIGHT;
    }

    /** Whether the visitor is taking a closer look, or on the way to one. */
    function isUpClose(): boolean {
        return model.mode === 'stepping-up' || model.mode === 'viewing';
    }

    /** Notices the first time that the visitor uses an artwork's controls, so they don't need telling how again. */
    function rememberWhetherControlsAreUsed(): void {
        const hung = model.artworkInReach;
        if (hasUsedControls || hung === undefined) return;
        const session = sessionAt(hung.index);
        hasUsedControls = session !== undefined && findPanel(session).isUsed;
    }

    function turnBy(radians: number): void {
        isDragging = !mouseCapture.isCaptured;
        model.turnBy(radians);
    }

    /** Returns how to use an artwork, in one line, and how to walk. */
    function addWalkHelp(help: Help): string {
        const [howToUse] = chooseHelp(help).split('\n');
        return `${howToUse}\n${isHandheld ? TOUCH_HELP : WALK_HELP}`.trim();
    }

    /** Returns the help for what the visitor is using now. Once their hand is out, they use it as they would a free mouse. */
    function chooseHelp({ touch, hand, mouse }: Help): string {
        if (isHandheld) return touch;
        return mouseCapture.isCaptured && !handKey.isHeld ? hand : mouse;
    }

    /** What the visitor hasn't done yet: how to use the controls of the artwork they look at, how to use the block, the pendulums or the rods that they're close to, how to walk, and how to look round. */
    function findHelpToShow(): string {
        if (model.mode !== 'walking') return '';
        if (model.artworkInReach !== undefined && !hasUsedControls) {
            const help = findHelp(model.artworkInReach);
            // A visitor who came by a link to an artwork starts here, and doesn't know yet that they can walk away from it
            return model.hasVisitorWalked ? chooseHelp(help) : addWalkHelp(help);
        }
        if (model.isTurntableInReach && !model.turntable.hasBeenTurned) return chooseHelp(TURN_HELP);
        if (model.isPendulumRowInReach && !model.pendulumRow.hasBeenStartedAgain) return chooseHelp(START_AGAIN_HELP);
        if (model.isWaveMachineInReach && !model.waveMachine.hasBeenTipped) return chooseHelp(TIP_HELP);
        const hasWalked = model.hasVisitorWalked;
        if (isHandheld) return hasWalked ? '' : TOUCH_HELP;
        if (mouseCapture.isCaptured || isDragging) return hasWalked ? '' : WALK_HELP;
        return hasWalked ? LOOK_HELP : FIRST_HELP;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const WALKING = { up: 'forward', none: 'none', down: 'back' } as const;
/** What the museum adds to the arcade controls. As the visitor takes a closer look at an artwork, the arrows work its controls, and WASD walks away from it. */
const CONTROLS = {
    sprint: { keys: ['Shift'], buttons: ['left-stick'] },
    hand: { keys: [' '], buttons: [] },
    stepUp: { keys: ['e'], buttons: ['a'] },
    stepBack: { keys: ['e', ' ', 'Escape', 'w', 'a', 's', 'd'], buttons: ['b'] },
    press: { keys: ['Enter'], buttons: ['a'] },
    previous: { keys: ['ArrowUp'], buttons: ['up'] },
    next: { keys: ['ArrowDown'], buttons: ['down'] },
    less: { keys: ['ArrowLeft'], buttons: ['left'] },
    more: { keys: ['ArrowRight'], buttons: ['right'] },
} satisfies ControlTable<string>;
/** What's kept clear of an artwork as the visitor steps up to it, in the view's pixels. */
const MARGIN = 16;
const BUTTONS_HEIGHT = 58;
/** The page's buttons are as big as ever on a small screen, so they cover more of the view. */
const HANDHELD_BUTTONS_HEIGHT = 88;
const PAD_WIDTH = 194;
/** The pad is as big as ever on a phone that's held upright, and the view is twice as tall, so it covers less of it. */
const PAD_HEIGHT = 130;
/**
 * How to use an artwork: with the mouse while it's free, with the visitor's
 * hand while the mouse is captured, and by touch. A captured mouse can also
 * use whatever the dot is over, but that's left to the menu, so that the help
 * teaches one way, which works for everything.
 */
type Help = Readonly<Record<'mouse' | 'hand' | 'touch', string>>;

function findHelp({ hasColumn, artwork }: HungArtwork): Help {
    // Only the ticket machine hangs with nothing beside it
    if (!hasColumn) return TICKET_HELP;
    if (artwork.loan !== undefined) return LOAN_HELP;
    return artwork.hasUsablePicture ? PICTURE_HELP : CONTROLS_HELP;
}

const CONTROLS_HELP = {
    mouse: 'Click or drag the controls to try them\nTap Space for a closer look',
    hand: 'Hold Space to try the controls\nTap Space for a closer look',
    touch: 'Tap or drag the controls to try them',
};
const PICTURE_HELP = {
    mouse: 'Click or drag the picture, or try its controls\nTap Space for a closer look',
    hand: 'Hold Space to touch the picture or controls\nTap Space for a closer look',
    touch: 'Tap or drag the picture, or try its controls',
};
/** The real works are only to be looked at. */
const LOAN_HELP = {
    mouse: 'Tap Space for a closer look',
    hand: 'Tap Space for a closer look',
    touch: '',
};
const TICKET_HELP = {
    mouse: 'Click the coin for a ticket',
    hand: 'Hold Space and click the coin for a ticket',
    touch: 'Tap the coin for a ticket',
};
const TURN_HELP = {
    mouse: 'Drag the block to turn it',
    hand: 'Hold Space and drag the block to turn it',
    touch: 'Drag the block to turn it',
};
const START_AGAIN_HELP = {
    mouse: 'Click the pendulums to start them again',
    hand: 'Hold Space and click the pendulums to start them again',
    touch: 'Tap the pendulums to start them again',
};
const TIP_HELP = {
    mouse: 'Drag a rod up or down',
    hand: 'Hold Space and drag a rod up or down',
    touch: 'Drag a rod up or down',
};
const TOUCH_HELP = 'Use the pad to walk, and drag to look around';
const LOOK_HELP = 'Click to look around with the mouse';
const WALK_HELP = 'Use the arrow keys or WASD to walk';
const FIRST_HELP = `${LOOK_HELP}\n${WALK_HELP}`;
/** How long the view takes to clear, after the map has taken the visitor somewhere. */
const WHITE_MS = 700;
/** How far a drag across the view's shorter side turns the visitor, in radians: by twice what they see from top to bottom. */
const TURN_PER_DRAG = (2 * FIELD_OF_VIEW * Math.PI) / 180;
/** How many times further than a mouse a finger turns them, since a thumb has less room to move in. */
const HANDHELD_TURN = 1.7;
const SKY = { skyColor: 0x86b7ea, groundColor: 0xe6eef2 };
/** How much of the daylight is left in a dark gallery, so its corners aren't quite lost. */
const STARLIGHT = 0.02;
const DAYLIGHT = { skyColor: 0xd6dbe1, groundColor: 0xb8afa3 };

/** Draws a white square, a pixel across, to be stretched over the view. */
function drawWhite(white: Graphics): void {
    white.rect(0, 0, 1, 1).fill(0xffffff);
}
