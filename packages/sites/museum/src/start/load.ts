import { definePixiLoader } from '@mvtjs/game-kit/entry-types';
import { createRandom } from '@mvtjs/game-kit/random';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import { fitShowcaseWidth, type MouseCapture } from '@mvtjs/site-kit/showcase';
import { createArtworkLoader, createShaderPrecompiler } from '../artworks';
import { HUNG_ARTWORKS } from '../data';
import { loadFonts } from '../fonts';
import type { MuseumModel } from '../models';
import { MuseumView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../views';
import './register-pixi-parts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LoadOptions {
    /** The museum. The page shares it, to show a button beside the artwork in view. */
    readonly model: MuseumModel;
    /** Captures the mouse to look round with. The page shares it, to free the mouse for its menu. */
    readonly mouseCapture: MouseCapture;
}

// ---------------------------------------------------------------------------
// Loader
// ---------------------------------------------------------------------------

/**
 * Loads what the visitor sees first, and returns how to start the museum. The
 * other artworks load as the visitor comes near them. The museum fits its
 * width to the page, so it fills the window.
 */
export const load = ({ model, mouseCapture }: LoadOptions) => definePixiLoader(async () => {
    const roomsByArtwork = HUNG_ARTWORKS.map(({ room }) => [room]);
    // The page creates the chip after the first artworks have started
    let chip: SfxChip<'audio90'> | undefined;
    const loader = createArtworkLoader({
        artworks: HUNG_ARTWORKS.map(({ artwork }) => artwork),
        isNeeded: (index) => model.isAnyRoomVisible(roomsByArtwork[index]),
        isRunning: model.isRunning,
        prepareView: createShaderPrecompiler().precompile,
        createRandomFor: (id) => createRandom({ seed: toSeed(model.ticket, id) }),
        visit: model,
        createSoundPlayerFor: (index) => (sound, options) => {
            if (model.isHeard(index)) chip?.play(sound, options);
        },
    });
    await Promise.all([loader.loadNeeded(), loadFonts()]);
    let viewWidth = SCREEN_WIDTH;
    return {
        kind: 'pixi',
        soundChip: 'audio90',
        get screenWidth() {
            return viewWidth;
        },
        screenHeight: SCREEN_HEIGHT,
        fitTo(width, height) {
            viewWidth = fitShowcaseWidth({ areaWidth: width, areaHeight: height, height: SCREEN_HEIGHT });
        },
        draws3d: true,
        arcadeControls: { showDpad: true, showPrimary: false },

        start({ stage, music, sfx, controls, gamepads, overlay }) {
            chip = sfx;
            const view = MuseumView({ model, sessionAt: loader.sessionAt, music, sfx, controls, gamepads, overlay, mouseCapture, viewWidth: () => viewWidth });
            stage.addChild(view);
            return {
                update(deltaMs) {
                    model.update(deltaMs);
                    loader.update(deltaMs);
                },
                destroy() {
                    chip = undefined;
                    stage.removeChild(view);
                    view.destroy({ children: true });
                },
            };
        },
    };
})();

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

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
