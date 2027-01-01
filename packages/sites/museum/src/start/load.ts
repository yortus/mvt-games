import type { GlProgram } from 'pixi.js';
import { isHandheldDevice } from '@mvtjs/game-kit/device';
import { definePixiLoader } from '@mvtjs/game-kit/entry-types';
import { createRandom } from '@mvtjs/game-kit/random';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import { fitShowcaseWidth, type MouseCapture } from '@mvtjs/site-kit/showcase';
import { createArtworkLoader, createShaderPrecompiler } from '../artworks';
import { HUNG_ARTWORKS } from '../data';
import { loadFonts } from '../fonts';
import type { LinkCopier, MuseumModel } from '../models';
import { MuseumView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../views';
import { loadBuildingShades } from './load-building-shades';
import './register-pixi-parts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LoadOptions {
    /** The museum. The page shares it, to show a button beside the artwork in view. */
    readonly model: MuseumModel;
    /** Copies the links that the plates on the walls are for. */
    readonly linkCopier: LinkCopier;
    /** Captures the mouse to look round with. The page shares it, to free the mouse for its menu. */
    readonly mouseCapture: MouseCapture;
    /** Called as the museum is first drawn. */
    readonly onDrawn: () => void;
}

// ---------------------------------------------------------------------------
// Loader
// ---------------------------------------------------------------------------

/**
 * Loads what the visitor sees first, and returns how to start the museum. The
 * other artworks load as the visitor comes near them. The museum fits its
 * width to the page, so it fills the window.
 */
export const load = ({ model, linkCopier, mouseCapture, onDrawn }: LoadOptions) => definePixiLoader(async () => {
    const roomsByArtwork = HUNG_ARTWORKS.map(({ room }) => [room]);
    // The page creates the chip after the first artworks have started
    let chip: SfxChip<'audio90'> | undefined;
    const shaderPrecompiler = createShaderPrecompiler();
    const loader = createArtworkLoader({
        artworks: HUNG_ARTWORKS.map(({ artwork }) => artwork),
        isNeeded: (index) => model.isAnyRoomVisible(roomsByArtwork[index]),
        isRunning: model.isRunning,
        minFrameMs: model.minFrameMs,
        prepareView: shaderPrecompiler.precompile,
        createRandomFor: (id) => createRandom({ seed: toSeed(model.ticket, id) }),
        visit: model,
        createSoundPlayerFor: (index) => (sound, options) => {
            if (model.isHeard(index)) chip?.play(sound, options);
        },
    });
    const [buildingShades] = await Promise.all([loadBuildingShades(), loader.loadNeeded(), loadFonts()]);
    let viewWidth = SCREEN_WIDTH;
    let pixelRatio = 1;
    let pageScale = 1;
    const maxPixelRatio = isHandheldDevice() ? HANDHELD_PIXEL_RATIO : undefined;
    return {
        kind: 'pixi',
        soundChip: 'audio90',
        get screenWidth() {
            return viewWidth;
        },
        screenHeight: SCREEN_HEIGHT,
        fitTo(width, height) {
            viewWidth = fitShowcaseWidth({ areaWidth: width, areaHeight: height, height: SCREEN_HEIGHT });
            pageScale = height / SCREEN_HEIGHT;
            pixelRatio = pageScale * Math.min(window.devicePixelRatio || 1, maxPixelRatio ?? Infinity);
            model.viewAspect = viewWidth / SCREEN_HEIGHT;
        },
        maxPixelRatio,
        draws3d: true,
        arcadeControls: { showDpad: true, showPrimary: false },

        start({ stage, music, sfx, controls, gamepads, overlay }) {
            chip = sfx;
            const view = MuseumView({ model, sessionAt: loader.sessionAt, buildingShades, linkCopier, prepareShaders, buildsPerFrame: 1, music, sfx, controls, gamepads, overlay, mouseCapture, viewWidth: () => viewWidth, pixelRatio: () => pixelRatio, pageScale: () => pageScale });
            stage.addChild(view);
            return {
                update(deltaMs) {
                    model.update(deltaMs);
                    loader.update(deltaMs);
                    linkCopier.update(deltaMs);
                },
                destroy() {
                    chip = undefined;
                    stage.removeChild(view);
                    view.destroy({ children: true });
                },
            };
        },
    };

    function prepareShaders(programs: readonly GlProgram[]): () => boolean {
        const areReady = shaderPrecompiler.precompilePrograms(programs);
        return () => {
            if (!areReady()) return false;
            // After the frame that this is part of, which draws the museum
            queueMicrotask(onDrawn);
            return true;
        };
    }
})();

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The most of a phone's own pixels to draw for each CSS pixel. It has about 3, and drawing them all makes it hot. */
const HANDHELD_PIXEL_RATIO = 2;

/**
 * Returns the number that an artwork grows from: one of its own for each
 * ticket. It comes from the artwork's id, not its place in the list, so that
 * hanging a new artwork never changes the others on an old ticket.
 */
function toSeed(ticket: number, artworkId: string): number {
    // FNV-1a's way of mixing letters into a number
    let seed = ticket;
    for (let i = 0; i < artworkId.length; i++) seed = Math.imul(seed ^ artworkId.charCodeAt(i), 0x01000193);
    return seed;
}
