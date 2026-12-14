import { refreshView, setRefresh, setUpdate, SKIP_DESCENDANTS, updateView } from '@mvtjs/html';
import {
    type ElementEntrySession, type EntrySession, type EntryStarter, type PixiEntryStarter, type SessionChips, type SoundChipFinder,
    type SoundChipKind, type SoundChipsByKind, startElementEntry, type StartOptions,
} from '../entry-types';
import { ARCADE_CONTROL_TABLE, type ArcadeControls, createArcadeControls, type Gamepads } from '../input';
import { createPageSound, type PageSound } from './page-sound';
import { fitPlayArea, type PlayArea } from './play-area';
import type { PixiStage } from './pixi-stage';
import './entry-host.css';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Runs one entry at a time, of either kind, inside an element. It prepares
 * the entry's renderer, starts and stops its sessions, and drives its frames
 * in the MVT order. It holds none of the page's state. The page decides when
 * to start, pause and stop.
 *
 * A Pixi entry draws on a stage that the host owns. The stage's code is in a
 * module of its own, which the host loads the first time it prepares a Pixi
 * entry. So a page that runs no Pixi entry loads no Pixi. An element entry
 * mounts into an element of its own. The host leaves that element out of the
 * page's `updateView` and `refreshView`, and ticks the entry's views itself,
 * through the session's `views`.
 */
export interface EntryHost {
    /** The starter of the entry running, if any. */
    readonly starter: EntryStarter | undefined;
    /** The session running, if any. */
    readonly session: EntrySession | undefined;
    /**
     * While paused, the session's models and its views' update steps are left
     * out. Its views are still refreshed and drawn, so it shows frozen. The
     * sound chip's clock stops too, so the chip fades its sound out and holds
     * every voice where it is.
     */
    isPaused: boolean;
    /**
     * Whether an entry plays over this host's entry, on a host of its own,
     * as over the site's showcase. This host's entry stands still, and its
     * sound chips pause, as while paused, so its music doesn't play under
     * the entry in front. They resume as it comes back to the front.
     *
     * The entry in front may play on the same chips, if it names the same
     * kind. Its host stops them as it starts, cutting this entry's sound, and
     * leaves them resumed as it stops. So this entry starts its music again
     * when it's in front once more, if it wants it back.
     */
    isBehind: boolean;
    /**
     * Whether the canvas is clear round the play area of the Pixi entries
     * started from now on, so what's behind the host's element shows there,
     * such as the showcase. Inside the play area, the entry's background
     * colour still fills it.
     */
    isClear: boolean;
    /**
     * Whether a Pixi entry that lays itself out (`fitTo`) is fitted to the
     * host's area, as it is by default. Off, it keeps the size it starts at,
     * the size its card lists, and is scaled to fit, as a fixed-size entry
     * is. The page turns it off for an entry launched from the showcase, so
     * it lands on the screen the showcase drew for it at that size. Set it
     * before the entry is prepared.
     */
    isFittedToArea: boolean;
    /**
     * Whether the page has turned the host's element a quarter turn
     * clockwise, with a CSS transform on it or an ancestor, so an entry wider
     * than tall plays on its side on a phone held upright. The host then fits
     * the entry to the element's own width and height, which run across and
     * down the turned element. It maps the pointer through the turn, and
     * `playRectFor` gives the play area as it shows. Only a Pixi entry can be
     * turned: the host maps the pointer for its stage alone.
     */
    isTurned: boolean;
    /**
     * Whether the GPU's time is measured for the Pixi entries the host runs,
     * for `takeGpuMs`. It costs a little each frame, so it is off until the
     * page asks for it.
     */
    isGpuTimed: boolean;
    /**
     * Returns the median time on the GPU of the Pixi entry's frames since the
     * last call, in milliseconds. Returns undefined if none were timed: while
     * `isGpuTimed` is off, while no Pixi entry runs, or where the browser
     * can't time the GPU. Give it to a performance meter as its `takeGpuMs`.
     */
    takeGpuMs: () => number | undefined;
    /**
     * Gets ready to start `starter`. For a Pixi entry, it loads Pixi, makes
     * the Pixi application, and fits the entry to the host's area if the
     * entry fits itself. For an element entry, which brings its own
     * renderers, it lets go of the Pixi application. So the host holds no
     * renderer it does not use.
     *
     * It also loads the page's sound, if the host was given one, with the
     * chip the entry plays on, and waits for them. So a session never starts
     * before its chip has loaded. An entry that makes no sound loads no chip.
     * Where audio cannot start, the chip stays silent.
     */
    prepare: (starter: EntryStarter) => Promise<void>;
    /**
     * Starts a session of `starter`, which must have been prepared. It ends
     * any session already running, and passes `options` on to the entry.
     */
    start: (starter: EntryStarter, options?: StartOptions) => void;
    /**
     * Ends the session, and starts a new one of the same entry, with the
     * same options. A session that restarts itself (`restart`) does so, and
     * goes on.
     */
    restart: () => void;
    /**
     * Ends the session. Returns a copy of its last frame's play area, where
     * the renderer allows one, for the page to show as it leaves.
     */
    stop: () => HTMLCanvasElement | undefined;
    /** Runs one frame. It advances the session's models, then updates and refreshes its views, then draws. */
    tick: (timeMs: number, deltaMs: number) => void;
    /**
     * Returns where an entry's play area would sit in the viewport, in CSS
     * pixels. The area is centred in the host's element and scaled to fit it,
     * as the host would scale it. While the host is turned, the rectangle is
     * the play area's own width and height, about the centre where it shows.
     * Until the host's element has a size, as before the page first lays it
     * out, the rectangle is empty, at the element's corner.
     */
    playRectFor: (target: PlayTarget) => Rect;
    /** Removes the host and everything it made. */
    destroy: () => void;
}

/** What `playRectFor` needs to know about an entry. */
export interface PlayTarget {
    /** The entry's play area, as its metadata gives it. */
    readonly screenWidth: number;
    readonly screenHeight: number;
    /** The entry's starter, once it is loaded. Its play area and scaling then take the place of the metadata's. */
    readonly starter?: EntryStarter;
    /** Whether it takes controls, which a touch page draws beside it. */
    readonly hasControls: boolean;
}

/** A rectangle in the viewport, in CSS pixels. */
export interface Rect {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** How to make an entry host. */
export interface EntryHostOptions {
    /** The element the entry plays in. The host fills it, and follows its size. */
    readonly element: HTMLElement;
    /** Whether the page is used by touch, so games get on-screen controls. */
    readonly isTouch: boolean;
    /**
     * Whether the entry takes input from the keyboard, the gamepads and the
     * touch controls. Defaults to true. It is false for an entry that only
     * plays, such as a preview.
     */
    readonly takesInput?: boolean;
    /**
     * The page's gamepads, which hold the arcade controls of the entry that
     * plays, and which the entry can listen to itself. The page polls them once a frame, before it ticks the host.
     * Without them, a gamepad doesn't play the entry.
     */
    readonly gamepads?: Gamepads;
    /**
     * The page's sound. The host plays each session on the sound's entry
     * chips of the kind the entry names, one for its music and one for its
     * sound effects, and prepares them along with the entry. The page owns the sound, sets its settings and destroys it.
     * Without it, the host's sessions play on silent chips.
     */
    readonly sound?: PageSound;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates an entry host, which runs entries inside `options.element`. */
export function createEntryHost(options: EntryHostOptions): EntryHost {
    const { element, isTouch } = options;
    const takesInput = options.takesInput ?? true;

    let starter: EntryStarter | undefined;
    /** What the entry was started with, for a restart. */
    let startOptions: StartOptions = {};
    let session: EntrySession | undefined;
    let isPaused = false;
    let isBehind = false;
    let isClear = false;
    let isFittedToArea = true;
    let isTurned = false;
    let isGpuTimed = false;
    let pixiStage: PixiStage | undefined;
    const sound = options.sound ?? createPageSound({ isEnabled: false });
    const isSoundOwned = options.sound === undefined;
    const findChip: SoundChipFinder = (kind) => sound.findSessionChips(kind);
    // The chip the session plays on, or undefined for a session that makes no sound
    let sessionChips: SessionChips<SoundChipKind> | undefined;

    // The session's arcade controls. The keys, the gamepads and the Pixi
    // stage's touch controls set what is held
    let controls: ArcadeControls | undefined;

    // The gamepads as an entry receives them, which ignore presses while it stands still
    const { gamepads } = options;
    const entryGamepads: StartOptions['gamepads'] = gamepads === undefined || !takesInput
        ? undefined
        : { listen: (listening) => gamepads.listen({ ...listening, isActive: () => !isStill() && listening.isActive() }) };

    // The element an element entry mounts into. The host ticks the entry's
    // views itself, so the page's walk skips this subtree.
    const entryElement = document.createElement('div');
    entryElement.className = 'entry-host-element';
    entryElement.hidden = true;
    setUpdate(entryElement, () => SKIP_DESCENDANTS);
    setRefresh(entryElement, () => SKIP_DESCENDANTS);
    element.append(entryElement);

    // The element's place in the viewport is kept as it changes, so nothing
    // reads layout while the page ticks
    let areaRect: Rect = { x: 0, y: 0, width: 0, height: 0 };
    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(element);
    fit();

    const host: EntryHost = {
        get starter() {
            return starter;
        },
        get session() {
            return session;
        },
        get isPaused() {
            return isPaused;
        },
        set isPaused(value) {
            // The page sets it every frame, so only a change reaches the chips
            if (value === isPaused) return;
            const wasStill = isStill();
            isPaused = value;
            holdChipsWhenStillChanges(wasStill);
        },
        get isBehind() {
            return isBehind;
        },
        set isBehind(value) {
            if (value === isBehind) return;
            const wasStill = isStill();
            isBehind = value;
            holdChipsWhenStillChanges(wasStill);
        },
        get isClear() {
            return isClear;
        },
        set isClear(value) {
            isClear = value;
        },
        get isFittedToArea() {
            return isFittedToArea;
        },
        set isFittedToArea(value) {
            isFittedToArea = value;
        },
        get isTurned() {
            return isTurned;
        },
        set isTurned(value) {
            isTurned = value;
        },
        get isGpuTimed() {
            return isGpuTimed;
        },
        set isGpuTimed(value) {
            isGpuTimed = value;
            if (pixiStage !== undefined) pixiStage.isGpuTimed = value;
        },

        takeGpuMs() {
            return starter?.kind === 'pixi' ? pixiStage?.takeGpuMs() : undefined;
        },

        async prepare(next) {
            await Promise.all([sound.prepare(next.soundChip), prepareRenderer(next)]);
        },

        start(next, options = {}) {
            host.stop();
            starter = next;
            startOptions = options;
            isPaused = false;
            sessionChips = next.soundChip === undefined ? undefined : sound.findSessionChips(next.soundChip);
            // No sound of the last session's carries into this one, and a chip left paused by it plays again,
            // unless this host starts behind another
            stopChips(sessionChips);
            if (isStill()) {
                sessionChips?.music.pause();
                sessionChips?.sfx.pause();
            }
            else {
                sessionChips?.music.resume();
                sessionChips?.sfx.resume();
            }
            controls = next.arcadeControls === undefined ? undefined : createControls();
            session = startSession(next, options, controls);
        },

        restart() {
            if (starter === undefined) return;
            if (session?.restart !== undefined) session.restart();
            else host.start(starter, startOptions);
        },

        stop() {
            if (session === undefined || starter === undefined) return undefined;
            const frame = starter.kind === 'pixi' ? pixiStage?.captureFrame() : undefined;
            controls?.destroy();
            controls = undefined;
            session.destroy();
            // Silenced, then resumed, so chips shared with a host behind this one aren't left paused for it
            stopChips(sessionChips);
            sessionChips?.music.resume();
            sessionChips?.sfx.resume();
            if (starter.kind === 'pixi') pixiStage?.hide();
            else entryElement.hidden = true;
            session = undefined;
            starter = undefined;
            sessionChips = undefined;
            return frame;
        },

        tick(timeMs, deltaMs) {
            if (session === undefined || starter === undefined) return;
            if (starter.kind === 'pixi') {
                pixiStage?.tick(timeMs);
                return;
            }
            const elementSession = session as ElementEntrySession;
            if (!isStill()) elementSession.update(deltaMs);
            const views = elementSession.views;
            if (!isStill()) {
                for (let i = 0; i < views.length; i++) updateView(views[i], deltaMs);
            }
            for (let i = 0; i < views.length; i++) refreshView(views[i]);
            elementSession.render();
        },

        playRectFor(target) {
            // Nowhere to play yet: fitting to nothing would give the play area at its own size, wherever it fell
            if (areaRect.width <= 0 || areaRect.height <= 0) return { x: areaRect.x, y: areaRect.y, width: 0, height: 0 };
            const pixiStarter = target.starter?.kind === 'pixi' ? target.starter : undefined;
            const screenWidth = pixiStarter?.screenWidth ?? target.screenWidth;
            const screenHeight = pixiStarter?.screenHeight ?? target.screenHeight;
            const area = fitPlayArea({
                areaWidth: areaRect.width,
                areaHeight: areaRect.height,
                screenWidth,
                screenHeight,
                integerScale: pixiStarter?.integerScale,
                devicePixelRatio: window.devicePixelRatio || 1,
                scaleStep: pixiStarter?.scaleStep,
                // Once a Pixi entry has loaded, its stage draws touch controls if it declares the arcade controls, whatever the site
                hasTouchControls: isTouch && (pixiStarter === undefined
                    ? target.hasControls
                    // An entry that lays itself out has its controls drawn over it, so the stage doesn't keep room for them, and neither does this
                    : pixiStarter.arcadeControls !== undefined && pixiStarter.fitTo === undefined),
            });
            return toViewportRect({ area, screenWidth, screenHeight, areaRect, isTurned });
        },

        destroy() {
            host.stop();
            resizeObserver.disconnect();
            pixiStage?.destroy();
            pixiStage = undefined;
            if (isSoundOwned) sound.destroy();
            entryElement.remove();
        },
    };

    return host;

    async function prepareRenderer(next: EntryStarter): Promise<void> {
        if (next.kind !== 'pixi') {
            pixiStage?.destroy();
            pixiStage = undefined;
            return;
        }
        fitStarter(next);
        const pixelArt = next.pixelArt ?? false;
        const draws3d = next.draws3d ?? false;
        // A stage that can draw 3D can draw any entry, so only a 2D stage is replaced for 3D
        const fits = pixiStage !== undefined && pixiStage.isPixelArt === pixelArt && (pixiStage.draws3d || !draws3d);
        if (fits) return;
        // Antialiasing is fixed when a renderer is made, so a change of style needs a new one.
        // PixiJS 3D adds itself to a renderer as it starts, so a 3D entry needs one made after its load.
        pixiStage?.destroy();
        pixiStage = undefined;
        const { createPixiStage } = await import('./pixi-stage');
        pixiStage = await createPixiStage({
            element,
            isPixelArt: pixelArt,
            draws3d,
            isTouch,
            takesInput,
            session: () => session,
            controls: () => controls,
            isPaused: isStill,
            isTurned: () => isTurned,
            findChip,
        });
        pixiStage.fit(areaRect.width, areaRect.height);
        pixiStage.isGpuTimed = isGpuTimed;
    }

    /** Whether the entry stands still: paused, or behind an entry playing over it. */
    function isStill(): boolean {
        return isPaused || isBehind;
    }

    /** Pauses the chips as the entry comes to stand still, voices held where they are, and resumes them as it moves again. */
    function holdChipsWhenStillChanges(wasStill: boolean): void {
        const isNowStill = isStill();
        if (isNowStill === wasStill) return;
        if (isNowStill) {
            sessionChips?.music.pause();
            sessionChips?.sfx.pause();
        }
        else {
            sessionChips?.music.resume();
            sessionChips?.sfx.resume();
        }
    }

    /**
     * Creates the arcade controls for the next session, before it starts, so
     * they can be passed to it. Only an entry whose starter declares
     * `arcadeControls` gets them. So the keys of an entry that listens to the
     * keyboard itself are left to it. The page starts sessions during its
     * frame, so the controls don't report anything as they are created. They ignore
     * presses of the keys and the gamepads' buttons while the host is paused.
     * They still count one released, so a key held across a pause stays held.
     */
    function createControls(): ArcadeControls {
        return createArcadeControls({
            table: takesInput ? ARCADE_CONTROL_TABLE : undefined,
            gamepads,
            isActive: () => !isStill(),
        });
    }

    function startSession(next: EntryStarter, options: StartOptions, nextControls: ArcadeControls | undefined): EntrySession {
        if (next.kind === 'pixi') {
            if (pixiStage === undefined) throw new Error('entry host: prepare a Pixi entry before starting it');
            fitStarter(next);
            return pixiStage.start(next, { ...options, controls: nextControls, gamepads: entryGamepads }, isClear);
        }
        entryElement.hidden = false;
        return startElementEntry(next, { ...options, controls: nextControls, gamepads: entryGamepads, element: entryElement, takesInput }, findChip);
    }

    /**
     * Follows the element's size. A Pixi entry is fitted again, and an
     * element entry follows its element itself. The size is the element's
     * own, before any transform, because a preview is drawn at its play size
     * and then scaled down.
     */
    function fit(): void {
        const bounds = element.getBoundingClientRect();
        areaRect = { x: bounds.left, y: bounds.top, width: element.offsetWidth, height: element.offsetHeight };
        if (pixiStage === undefined) return;
        if (starter?.kind === 'pixi' && fitStarter(starter)) session?.resize?.();
        pixiStage.fit(areaRect.width, areaRect.height);
    }

    /** Fits a Pixi entry that lays itself out (`fitTo`) to the host's area, once it has one, unless `isFittedToArea` is off. Returns whether it did. */
    function fitStarter(next: PixiEntryStarter): boolean {
        if (!isFittedToArea || next.fitTo === undefined || areaRect.width <= 0 || areaRect.height <= 0) return false;
        next.fitTo(areaRect.width, areaRect.height);
        return true;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Stops everything on `chip` at once, so nothing of one session's carries
 * into the next. A paused chip cuts its voices as it stops, rather than
 * letting them fade out as it resumes, so the chip is paused for its stop,
 * then left paused or not, as it was.
 */
function stopChip(chip: SoundChipsByKind[SoundChipKind]): void {
    const wasPaused = chip.isPaused;
    chip.pause();
    chip.stop();
    if (!wasPaused) chip.resume();
}

/** Stops everything on a session's chips, as `stopChip` does each one. */
function stopChips(chips: SessionChips<SoundChipKind> | undefined): void {
    if (chips === undefined) return;
    stopChip(chips.music);
    stopChip(chips.sfx);
}

/** What `toViewportRect` converts. */
interface ViewportRectOptions {
    /** The play area, fitted to the host's area. */
    readonly area: PlayArea;
    /** The entry's play area, in its own pixels. */
    readonly screenWidth: number;
    readonly screenHeight: number;
    /** The host's area: its corner where it shows in the viewport, and its own width and height. */
    readonly areaRect: Rect;
    /** Whether the host's area is turned a quarter turn clockwise. */
    readonly isTurned: boolean;
}

/**
 * Converts a play area, fitted to the host's area, to a rectangle in the
 * viewport. A turned area's own corner is at the top right of where it
 * shows, with its own x running down the screen and its own y running left,
 * so the play area's centre is found through the turn.
 */
function toViewportRect(options: ViewportRectOptions): Rect {
    const { area, screenWidth, screenHeight, areaRect, isTurned } = options;
    const width = screenWidth * area.scale;
    const height = screenHeight * area.scale;
    // The play area's top left corner, from the area's own corner
    const ownX = area.offsetX * area.scale;
    const ownY = area.offsetY * area.scale;
    if (!isTurned) return { x: areaRect.x + ownX, y: areaRect.y + ownY, width, height };
    // Turned, the area shows `areaRect.height` wide, so its right edge is there
    const centreX = areaRect.x + areaRect.height - (ownY + height / 2);
    const centreY = areaRect.y + ownX + width / 2;
    return { x: centreX - width / 2, y: centreY - height / 2, width, height };
}
