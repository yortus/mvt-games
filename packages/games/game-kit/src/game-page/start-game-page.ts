import { destroyElement, refreshView, updateView } from '@mvtjs/html';
import { createPerformanceMeter, type MetricKind, type PerformanceMeter, type PerformanceMetrics } from '@mvtjs/utils';
import { isTouchDevice } from '../device';
import type { EntryStarter, PlayRect } from '../entry-types';
import { createGamepads, type Gamepads } from '../input';
import { createEntryHost, createPageSound, MAX_STEP_MS, type PageSound } from '../runner';
import './game-page.css';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A standalone game's page, running. It holds the game, the page's sound
 * and the loop. You build the rest of the page on it yourself, such as a
 * pause menu, the sound's settings and a Perfmon.
 */
export interface GamePage {
    /**
     * The page's element, which fills its parent and holds the game. Append
     * your own views to it, and they show over the game. The page updates
     * and refreshes every view in it each frame, whether the game is paused
     * or not, and destroys them with the page.
     */
    readonly element: HTMLElement;
    /** Resolves once the game has loaded and started. It rejects if the game can't be prepared. */
    readonly ready: Promise<void>;
    /**
     * Whether the game stands still. While it's paused, its models, its
     * views' update steps and its sound chips all stop, and it still shows.
     * The page never pauses the game itself. Set it from an event's handler,
     * such as a key's, rather than from a view's update or refresh step.
     */
    isPaused: boolean;
    /**
     * The page's sound. It starts with the sound on and both volumes half
     * way. You set `isMuted` and `settings`, and you keep them between
     * visits if you like, since the page doesn't keep them. Its `pageSfx`
     * chip plays on while the game is paused, so it suits a pause menu's
     * own sounds. The page destroys the sound.
     */
    readonly sound: PageSound;
    /**
     * The page's gamepads, which play a game that uses the arcade controls.
     * The page polls them each frame before the game ticks, whether the game
     * is paused or not. So your own views can listen to them too, such as a
     * pause menu that Start opens.
     */
    readonly gamepads: Gamepads;
    /**
     * Where the game's play area shows in the window, in CSS pixels. A view
     * that matches the game's look works out the game's scale from it. The
     * scale is the rectangle's width divided by the play area's own width.
     * The rectangle is empty until the page has been laid out.
     */
    readonly playRect: PlayRect;
    /**
     * Whether the page measures each frame's time, for a Perfmon to show.
     * Measuring uses a little time each frame, so it's off until you turn
     * it on. Each time it's turned on, the measurements start afresh.
     */
    isMeasured: boolean;
    /** What the page has measured, or undefined while `isMeasured` is off. Pass it to a Perfmon as its `metrics`. */
    readonly metrics: PerformanceMetrics | undefined;
    /** The metrics that the page can't measure for this game, which a Perfmon shows as n/a. */
    readonly unmeasuredMetrics: readonly MetricKind[];
    /** Stops the game, and removes everything on the page. */
    destroy: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GamePageOptions {
    /** How to start the game, already loaded, so a game that draws in 3D has imported PixiJS 3D first. */
    readonly starter: EntryStarter;
    /** The element the page fills. Defaults to the document's body. */
    readonly parent?: HTMLElement;
    /**
     * Whether a touch screen gets the starter's touch controls, and room for
     * them round the play area. Defaults to true. A game that isn't played
     * by touch passes false. Then a laptop with a touch screen shows the
     * game at the size that any other screen does.
     */
    readonly hasTouchControls?: boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Starts a standalone game on a page of its own. A standalone game plays
 * without a site's card wall round it. The page runs the game in an entry
 * host, in the MVT order, each frame, with the steps clamped as a site's
 * page clamps them.
 *
 * It returns the page at once, before the game has loaded, so you can set
 * the sound and add your views before the game's first frame. The page
 * only runs the game. It doesn't draw a pause menu, handle a key or keep a
 * setting. You build those on what it returns, your own way, or with the
 * kit's plain ones (`createGamePageModel` and `GamePageView`).
 *
 * The game keeps its own saves. It decides when to save, what a save holds
 * and when to load one, such as from a title screen's Continue, and keeps
 * them with `createLocalStore`, from the kit's `storage`. The page doesn't
 * call the session's `saveGame` or `loadGame`, which are for a site's offer
 * to resume an entry.
 *
 * The sound starts as the visitor first presses a key or a gamepad's button,
 * or taps, since browsers don't play sound before that.
 */
export function startGamePage(options: GamePageOptions): GamePage {
    const { starter } = options;
    const parent = options.parent ?? document.body;
    const isTouch = (options.hasTouchControls ?? true) && isTouchDevice();

    const element = document.createElement('div');
    element.className = 'game-page';
    const stage = document.createElement('div');
    stage.className = 'game-page-stage';
    element.append(stage);
    parent.append(element);

    const gamepads = createGamepads();
    const sound = createPageSound({ isEnabled: true, gamepads });
    const host = createEntryHost({ element: stage, isTouch, sound, gamepads });

    // Where the play area shows, measured again only after the stage changes size
    let playRect = measurePlayRect();
    let isPlayRectStale = false;
    const resizeObserver = new ResizeObserver(() => {
        isPlayRectStale = true;
    });
    resizeObserver.observe(stage);

    // The GPU's time can be measured only for a game that Pixi draws
    const unmeasuredMetrics: readonly MetricKind[] = starter.kind === 'pixi'
        ? starter.unmeasuredMetrics ?? []
        : ['gpuMs', ...(starter.unmeasuredMetrics ?? [])];
    let isPaused = false;
    // The meter, which measures each frame while the page is measured
    let meter: PerformanceMeter | undefined;
    let isDestroyed = false;
    let lastTimeMs: number | undefined;
    let frameId = requestAnimationFrame(frame);

    const ready = host.prepare(starter).then(() => {
        if (isDestroyed) return;
        host.start(starter);
        // A game starts playing, so a pause that was set while it loaded is set again
        host.isPaused = isPaused;
    });

    return {
        element,
        ready,
        get isPaused() {
            return isPaused;
        },
        set isPaused(value) {
            isPaused = value;
            host.isPaused = value;
        },
        sound,
        gamepads,
        get playRect() {
            return playRect;
        },
        get isMeasured() {
            return meter !== undefined;
        },
        set isMeasured(value) {
            if (value === (meter !== undefined)) return;
            host.isGpuTimed = value;
            meter?.destroy();
            meter = value ? createPerformanceMeter({ takeGpuMs: host.takeGpuMs }) : undefined;
        },
        get metrics() {
            return meter;
        },
        unmeasuredMetrics,
        destroy() {
            if (isDestroyed) return;
            isDestroyed = true;
            cancelAnimationFrame(frameId);
            resizeObserver.disconnect();
            meter?.destroy();
            meter = undefined;
            host.destroy();
            sound.destroy();
            destroyElement(element);
        },
    };

    function frame(timeMs: number): void {
        meter?.startFrame();
        const deltaMs = lastTimeMs === undefined ? 0 : Math.min(timeMs - lastTimeMs, MAX_STEP_MS);
        lastTimeMs = timeMs;
        if (isPlayRectStale) {
            isPlayRectStale = false;
            playRect = measurePlayRect();
        }
        // Before anything ticks, so what the gamepads report is input between ticks, as a key's is
        gamepads.poll(deltaMs);
        host.tick(timeMs, deltaMs);
        // The views that were added to the page. The host ticks the game's own views
        updateView(element, deltaMs);
        refreshView(element);
        meter?.endFrame();
        frameId = requestAnimationFrame(frame);
    }

    /**
     * Returns where the game's play area shows in the window. A Pixi game's
     * play area is fitted to the stage, as the host fits it. A game that
     * brings its own renderers fills the stage.
     */
    function measurePlayRect(): PlayRect {
        if (starter.kind === 'pixi') {
            return host.playRectFor({
                screenWidth: starter.screenWidth,
                screenHeight: starter.screenHeight,
                starter,
                hasControls: starter.arcadeControls !== undefined,
            });
        }
        const bounds = stage.getBoundingClientRect();
        return { x: bounds.left, y: bounds.top, width: bounds.width, height: bounds.height };
    }
}
