import { isHandheldDevice } from '../../device';
import { createLocalStore, type LocalStore } from '../../storage';
import type { GamePage } from '../start-game-page';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The kit's plain settings for a standalone game's page. They are whether
 * the game is paused, whether the sound is off, the music's volume, the
 * sound effects' volume, and whether the Perfmon is open. Each change is
 * set on the page at once, and the sound's settings are kept in the
 * visitor's browser between visits.
 *
 * Use this model only if these settings suit your game. For other
 * settings, such as one volume, write your own model on a `GamePage` in
 * the same way.
 */
export interface GamePageModel {
    /** Whether the game stands still, with the pause menu over it. */
    readonly isPaused: boolean;
    /** Whether every sound is off, whatever the volumes are. */
    readonly isMuted: boolean;
    /**
     * The music's volume, as a slider's position from 0 to 1. A value set
     * outside that range is clamped to it.
     */
    musicVolume: number;
    /** The sound effects' volume, from 0 to 1, as for `musicVolume`. */
    sfxVolume: number;
    /**
     * Whether the page offers the Perfmon, a panel of how fast the page
     * runs. It stays the same for the page's life, so a view reads it once.
     */
    readonly hasPerfmon: boolean;
    /** Whether the Perfmon is open. It is always false on a page that doesn't offer it. */
    readonly isPerfmonOpen: boolean;
    /** Pauses the game, or plays it on if it's paused. */
    togglePause: () => void;
    /** Pauses the game, if it's playing. */
    pause: () => void;
    /** Plays the game on, if it's paused. */
    resume: () => void;
    /** Turns the sound off, or on again if it's off. */
    toggleMute: () => void;
    /** Opens the Perfmon, or closes it if it's open. A page that doesn't offer the Perfmon ignores the call. */
    togglePerfmon: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GamePageModelOptions {
    /**
     * The page that the model sets. It sets the page's pause, its sound
     * and whether it's measured. A `GamePage` is one, and a test passes a
     * plain object.
     */
    readonly page: Pick<GamePage, 'isPaused' | 'isMeasured' | 'sound'>;
    /**
     * The game's id. The model keeps whether the sound is off at
     * `<id>:muted`, and the two volumes at `<id>:volumes`.
     */
    readonly id: string;
    /**
     * Whether the page offers the Perfmon. Defaults to false. The model
     * only turns the page's measuring on and off. You add the panel to the
     * page yourself (`PerfmonFloatView`, from the kit's `perfmon`).
     */
    readonly hasPerfmon?: boolean;
    /** Where the sound's settings are kept. Defaults to the browser's local storage. */
    readonly store?: LocalStore;
}

/** The volume a page's music and sound effects start at, as on the sites before the visitor moves a slider. */
export const DEFAULT_VOLUME = 0.5;

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the plain settings for `options.page`. It sets the page's sound
 * as the visitor left it on their last visit. On a first visit, both
 * volumes are half way, and the sound is on, except on a phone or a tablet,
 * where it starts off, as on the sites.
 */
export function createGamePageModel(options: GamePageModelOptions): GamePageModel {
    const { page, id } = options;
    const store = options.store ?? createLocalStore();
    const hasPerfmon = options.hasPerfmon ?? false;
    const mutedKey = `${id}:muted`;
    const volumesKey = `${id}:volumes`;

    const keptMuted = store.readJson(mutedKey);
    const keptVolumes = parseVolumes(store.readJson(volumesKey));
    page.sound.isMuted = typeof keptMuted === 'boolean' ? keptMuted : isHandheldDevice();
    page.sound.settings = {
        musicVolume: clampVolume(keptVolumes?.music ?? DEFAULT_VOLUME),
        sfxVolume: clampVolume(keptVolumes?.sfx ?? DEFAULT_VOLUME),
    };

    return {
        get isPaused() {
            return page.isPaused;
        },
        get isMuted() {
            return page.sound.isMuted;
        },
        get musicVolume() {
            return page.sound.settings.musicVolume;
        },
        set musicVolume(value) {
            setVolumes(clampVolume(value), page.sound.settings.sfxVolume);
        },
        get sfxVolume() {
            return page.sound.settings.sfxVolume;
        },
        set sfxVolume(value) {
            setVolumes(page.sound.settings.musicVolume, clampVolume(value));
        },
        hasPerfmon,
        get isPerfmonOpen() {
            return page.isMeasured;
        },
        togglePause() {
            page.isPaused = !page.isPaused;
        },
        pause() {
            page.isPaused = true;
        },
        resume() {
            page.isPaused = false;
        },
        toggleMute() {
            page.sound.isMuted = !page.sound.isMuted;
            store.writeJson(mutedKey, page.sound.isMuted);
        },
        togglePerfmon() {
            if (hasPerfmon) page.isMeasured = !page.isMeasured;
        },
    };

    function setVolumes(musicVolume: number, sfxVolume: number): void {
        page.sound.settings = { musicVolume, sfxVolume };
        store.writeJson(volumesKey, { music: musicVolume, sfx: sfxVolume });
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The two volumes, as the model keeps them in the visitor's browser. */
interface KeptVolumes {
    readonly music: number;
    readonly sfx: number;
}

/**
 * Returns the volumes kept in the visitor's browser, or undefined if `value`
 * doesn't hold them. An older version of the game may have written `value`,
 * so a volume that isn't a number becomes the volume the page starts at.
 */
function parseVolumes(value: unknown): KeptVolumes | undefined {
    if (typeof value !== 'object' || value === null) return undefined;
    const { music, sfx } = value as Partial<Record<keyof KeptVolumes, unknown>>;
    return {
        music: typeof music === 'number' ? music : DEFAULT_VOLUME,
        sfx: typeof sfx === 'number' ? sfx : DEFAULT_VOLUME,
    };
}

/** Returns `value` held between 0 and 1. A value that isn't a number becomes 0. */
function clampVolume(value: number): number {
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}
