import { destroyElement, refreshView, updateView } from '@mvtjs/html';
import { isHandheldDevice, isTouchDevice } from '../device';
import type { EntryStarter } from '../entry-types';
import { createEntryHost, createPageSound, MAX_STEP_MS, type SoundSettings } from '../runner';
import { createLocalStore } from '../storage';
import { createGamePageModel } from './game-page-model';
import { GamePageView } from './game-page-view';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A standalone game's page, running. */
export interface GamePage {
    /** Stops the game, and removes everything the page made. */
    destroy: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GamePageOptions {
    /**
     * The game's id. The key that the page keeps in the visitor's browser,
     * whether the sound is off, starts with it.
     */
    readonly id: string;
    /** How to start the game, already loaded, so a game that draws in 3D has imported PixiJS 3D first. */
    readonly starter: EntryStarter;
    /** The element the page fills. Defaults to the document's body. */
    readonly parent?: HTMLElement;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Starts a standalone game on a page of its own: a game that plays without a
 * site's card wall round it. It runs the game in an entry host, in the MVT
 * order, each frame, with the steps clamped as a site's page clamps them.
 *
 * The game keeps its own saves. It decides when to save, what a save holds
 * and when to load one, such as from a title screen's Continue, and keeps
 * them with `createLocalStore`, from the kit's `storage`. The page doesn't
 * call the session's `saveGame` or `loadGame`, which are for a site's offer
 * to resume an entry.
 *
 * Escape pauses the game, and M turns the sound off, which the page
 * remembers. The sound starts as the visitor first presses a key or taps,
 * since browsers play no sound before that. On a phone or a tablet, it
 * starts off, as on the sites.
 */
export async function startGamePage(options: GamePageOptions): Promise<GamePage> {
    const { id, starter } = options;
    const parent = options.parent ?? document.body;
    const store = createLocalStore();
    const mutedKey = `${id}:muted`;
    const kept = store.readJson(mutedKey);
    const model = createGamePageModel({ isMuted: typeof kept === 'boolean' ? kept : isHandheldDevice() });

    const page = document.createElement('div');
    page.className = 'game-page';
    const stage = document.createElement('div');
    stage.className = 'game-page-stage';
    const view = GamePageView({ model });
    page.append(stage, view);
    parent.append(page);
    // Drawn once now, so the overlay and the note start hidden, rather than showing until the first frame
    refreshView(view);

    const sound = createPageSound({ isEnabled: true });
    sound.settings = SOUND_SETTINGS;
    sound.isMuted = model.isMuted;
    const host = createEntryHost({ element: stage, isTouch: isTouchDevice(), sound });
    await host.prepare(starter);
    host.start(starter);

    let keptMuted = model.isMuted;
    let lastTimeMs: number | undefined;
    let frameId = requestAnimationFrame(frame);

    return {
        destroy() {
            cancelAnimationFrame(frameId);
            host.destroy();
            sound.destroy();
            destroyElement(view);
            page.remove();
        },
    };

    function frame(timeMs: number): void {
        const deltaMs = lastTimeMs === undefined ? 0 : Math.min(timeMs - lastTimeMs, MAX_STEP_MS);
        lastTimeMs = timeMs;
        followModel();
        host.tick(timeMs, deltaMs);
        updateView(view, deltaMs);
        refreshView(view);
        frameId = requestAnimationFrame(frame);
    }

    /** Pauses the game and turns the sound off as the model says. The host passes on only a change. */
    function followModel(): void {
        host.isPaused = model.isPaused;
        if (model.isMuted === keptMuted) return;
        keptMuted = model.isMuted;
        sound.isMuted = keptMuted;
        store.writeJson(mutedKey, keptMuted);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The music's and the sound effects' volumes, as on the sites before the visitor moves a slider. */
const SOUND_SETTINGS: SoundSettings = { musicVolume: 0.5, sfxVolume: 0.5 };
