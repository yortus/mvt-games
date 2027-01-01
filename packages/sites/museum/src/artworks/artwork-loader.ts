import type { Container } from 'pixi.js';
import type { Random } from '@mvtjs/game-kit/random';
import type { Artwork, ArtworkSession, PlaySound, SharedModel, SharedModelSource, ShareModel, StartArtwork } from './artwork';
import type { Visit } from './visit';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Loads the artworks that the visitor could soon see, starts them, and
 * advances those that run. It lets go of an artwork that's far away, so the
 * museum never holds more than a gallery or so of them. An artwork that's
 * come back to starts afresh, and its code is loaded only once.
 *
 * Artworks can share a model. It lasts for as long as any of them does, and
 * advances while any of them runs.
 */
export interface ArtworkLoader {
    /** Returns the artwork at `index`, started, or undefined while it isn't ready. Whoever shows its view destroys it. */
    readonly sessionAt: (index: number) => ArtworkSession | undefined;
    /** Loads the code of the artworks needed now, and starts them all at once. It resolves when they're ready, or have failed to load. */
    readonly loadNeeded: () => Promise<void>;
    /** Starts or lets go of artworks. It leaves a moment between one start and the next (`START_GAP_MS`), since each one's first picture takes a while to draw. */
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ArtworkLoaderOptions {
    readonly artworks: readonly Artwork[];
    /** Whether the visitor could see the artwork at `index`, or could soon. */
    readonly isNeeded: (index: number) => boolean;
    /** Whether the artwork at `index` runs, rather than standing still. */
    readonly isRunning: (index: number) => boolean;
    /** The shortest time between one step of the artwork at `index` and the next, in milliseconds. A far one moves in fewer, longer steps. */
    readonly minFrameMs: (index: number) => number;
    /** Creates what an artwork or a shared model grows from, by its id. It's called each time one starts. */
    readonly createRandomFor: (id: string) => Random;
    readonly visit: Visit;
    /** Returns what the artwork at `index` plays its sounds with. */
    readonly createSoundPlayerFor: (index: number) => PlaySound;
    /**
     * Prepares an artwork's view to be drawn, such as by compiling its
     * shaders in the background. Returns a function that checks whether it's
     * ready. Until then, the artwork isn't at `sessionAt`, and stands still.
     */
    readonly prepareView?: (view: Container) => () => boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createArtworkLoader({ artworks, isNeeded, isRunning, minFrameMs, createRandomFor, visit, createSoundPlayerFor, prepareView }: ArtworkLoaderOptions): ArtworkLoader {
    const slots: Slot[] = artworks.map((artwork, index) => ({ artwork, index, loading: undefined, start: undefined, session: undefined, isReady: undefined, waitingMs: 0 }));
    const sharedModels: SharedModelInUse[] = [];
    let msToNextStart = 0;
    return {
        sessionAt(index) {
            const { session, isReady } = slots[index];
            return isReady === undefined ? session : undefined;
        },

        async loadNeeded() {
            const needed = slots.filter((_, index) => isNeeded(index));
            await Promise.all(needed.map(load));
            for (const slot of needed) {
                if (slot.session === undefined) start(slot);
            }
        },

        update(deltaMs) {
            msToNextStart = Math.max(0, msToNextStart - deltaMs);
            for (let i = 0; i < slots.length; i++) {
                const slot = slots[i];
                if (!isNeeded(i)) {
                    letGo(slot);
                    continue;
                }
                if (slot.session !== undefined) {
                    checkReady(slot);
                    if (slot.isReady === undefined && isRunning(i)) run(slot, slot.session, deltaMs);
                }
                else if (slot.start === undefined) void load(slot);
                else if (msToNextStart === 0 && deltaMs > 0) {
                    msToNextStart = START_GAP_MS;
                    start(slot);
                }
            }
            for (let i = 0; i < sharedModels.length; i++) {
                if (isAnyRunning(sharedModels[i].users)) sharedModels[i].model.update(deltaMs);
            }
        },
    };

    function run(slot: Slot, session: ArtworkSession, deltaMs: number): void {
        slot.waitingMs += deltaMs;
        if (slot.waitingMs < minFrameMs(slot.index) - FRAME_SLACK_MS) return;
        session.update?.(slot.waitingMs);
        slot.waitingMs = 0;
    }

    function start(slot: Slot): void {
        const shareModel: ShareModel = (source) => findSharedModel(source, slot);
        slot.session = slot.start?.({ random: createRandomFor(slot.artwork.id), visit, shareModel, playSound: createSoundPlayerFor(slot.index) });
        if (slot.session === undefined) return;
        slot.isReady = prepareView?.(slot.session.view);
        checkReady(slot);
    }

    function checkReady(slot: Slot): void {
        if (slot.isReady?.() === true) slot.isReady = undefined;
    }

    function findSharedModel<Model extends SharedModel>(source: SharedModelSource<Model>, user: Slot): Model {
        let shared = sharedModels.find((each) => each.source === source);
        if (shared === undefined) {
            shared = { source, model: source.create({ random: createRandomFor(source.id) }), users: [] };
            sharedModels.push(shared);
        }
        if (!shared.users.includes(user)) shared.users.push(user);
        // Only this source could have created it
        return shared.model as Model;
    }

    function isAnyRunning(users: readonly Slot[]): boolean {
        for (let i = 0; i < users.length; i++) {
            const { session, isReady } = users[i];
            if (session !== undefined && isReady === undefined && isRunning(slots.indexOf(users[i]))) return true;
        }
        return false;
    }

    function letGo(slot: Slot): void {
        if (slot.session === undefined) return;
        // Nothing has shown the view of an artwork that isn't ready, so nothing else destroys it
        if (slot.isReady !== undefined) slot.session?.view.destroy({ children: true });
        slot.session = undefined;
        slot.isReady = undefined;
        for (let i = sharedModels.length - 1; i >= 0; i--) {
            const { users } = sharedModels[i];
            if (!users.includes(slot)) continue;
            users.splice(users.indexOf(slot), 1);
            if (users.length === 0) sharedModels.splice(i, 1);
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface Slot {
    readonly artwork: Artwork;
    readonly index: number;
    /** The load that's under way, if there is one. */
    loading: Promise<void> | undefined;
    start: StartArtwork | undefined;
    session: ArtworkSession | undefined;
    /** Checks whether the session's view is ready to draw. It's here only until it is. */
    isReady: (() => boolean) | undefined;
    /** The time that the session hasn't moved by yet. */
    waitingMs: number;
}

/** A model that artworks share, and those of them that have started. */
interface SharedModelInUse {
    readonly source: SharedModelSource;
    readonly model: SharedModel;
    readonly users: Slot[];
}

/** Loads an artwork's code, unless that's done or under way. After a load that fails, as when the network drops, its frame stays blank for a while, and then it tries again. */
function load(slot: Slot): Promise<void> {
    slot.loading ??= slot.artwork.load().then(
        (start) => {
            slot.start = start;
        },
        async (error: unknown) => {
            console.warn(`The museum couldn't load "${slot.artwork.title}"`, error);
            // Real time, since it's the network that needs it, and nothing in the museum waits for it
            setTimeout(() => {
                slot.loading = undefined;
            }, RETRY_MS);
        },
    );
    return slot.loading;
}

const RETRY_MS = 5000;

/** How much sooner than its time a step can come, since frames are never exactly as long as each other. */
const FRAME_SLACK_MS = 4;

/** How long it leaves between one start and the next. */
export const START_GAP_MS = 200;
