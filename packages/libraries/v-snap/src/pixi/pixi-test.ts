import { BatchableGraphics, type BitmapFont, BitmapFontManager, Cache, Container } from 'pixi.js';
import { type CanvasTest, type CanvasTestDefinition, createConfiguredTest } from '../browser';
import { drawPixiImage, type PixiImageOptions, preparePixiPose } from './pixi-image';
import type { PixiViewSettings, PixiViewsOptions } from './pixi-views';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Declares a visual test of a Pixi view. The pose returns the view, which is
 * any Pixi container. v-snap draws it with the project's options for Pixi
 * views (`pixiViews` in `vsnap.config.ts`) and the test's own, and compares
 * the actual image with its reference image. By default, the reference is
 * `<the test file's stem>.<describe blocks>-<name>.png`, beside the test file.
 *
 * ```ts
 * pixiTest('three lives left', () => LivesView({ lives: 3 }));
 * pixiTest('the whole screen', { width: 320, height: 240 }, () => createScreen());
 * ```
 */
export const pixiTest: CanvasTest<Container, PixiImageOptions> = createConfiguredTest('pixi', (settings: PixiViewSettings | undefined) => createPixiDefinition(settings));

/**
 * Creates what `pixiTest` does with its views, from the project's options for
 * them. A test's own options override the project's. A view is drawn smooth
 * unless either says that it's pixel art.
 */
export function createPixiDefinition(settings: PixiViewsOptions = {}): CanvasTestDefinition<Container, PixiImageOptions> {
    return {
        viewName: 'a Pixi container',
        isView: (value) => value instanceof Container,
        // The pose makes its textures with the defaults that this sets, and
        // its bitmap text with fonts of its own.
        beforePose: (options) => {
            patchPixiPools();
            forgetBitmapFonts();
            preparePixiPose(addDefaults(options));
        },
        prepare: settings.prepare,
        draw: (view, options) => drawPixiImage(view, { ...addDefaults(options), maxPixels: options.maxPixels }),
        dispose: settings.dispose ?? ((view) => view.destroy({ children: true })),
    };

    /** Returns a test's options, with the project's in place of those that it leaves out, or sets to undefined. */
    function addDefaults(options: PixiImageOptions): PixiImageOptions {
        return { ...options, pixelArt: options.pixelArt ?? settings.pixelArt, background: options.background ?? settings.background };
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

let isPatched = false;

/**
 * Patches a Pixi bug that lets one actual image change the next, once per
 * page. In Pixi 8.21, `BatchableGraphics.reset()` leaves `roundPixels` as
 * it was. So a batch that a rounded (pixel-art) graphic returned to the
 * pool rounds the curves of the next graphics context built from the pool.
 * This patch clears `roundPixels` on reset, until Pixi does that itself.
 */
function patchPixiPools(): void {
    if (isPatched) return;
    isPatched = true;
    const reset = BatchableGraphics.prototype.reset;
    BatchableGraphics.prototype.reset = function (this: BatchableGraphics) {
        reset.call(this);
        this.roundPixels = 0;
    };
}

/** The bitmap fonts that Pixi made for itself, for `BitmapText` in a family that no installed font has. */
const madeFonts = new Set<BitmapFont>();

/**
 * Starts noting each bitmap font that Pixi makes for itself.
 * A `BitmapText` whose family has no installed font gets one that Pixi
 * makes the first time it is asked for, and keeps for the page's life. Its
 * glyphs are packed into a texture in the order that they are first asked
 * for, and the texture is mipmapped. So small text is drawn from a mipmap,
 * where each glyph blends with its neighbours, and those depend on the text
 * that earlier tests drew. A font that the project installs by name, with
 * `BitmapFont.install`, is the project's own, and isn't noted.
 */
function watchBitmapFonts(): void {
    const getFont = BitmapFontManager.getFont.bind(BitmapFontManager);
    BitmapFontManager.getFont = (text, style) => {
        const font = getFont(text, style);
        // Pixi looks up an installed font by this name first.
        const installedName = `${style.fontFamily}-bitmap`;
        const isInstalled = Cache.has(installedName) && Cache.get(installedName) === font;
        if (!isInstalled && !madeFonts.has(font)) {
            madeFonts.add(font);
            font.once('destroy', () => madeFonts.delete(font));
        }
        return font;
    };
}

/**
 * Destroys the bitmap fonts that Pixi made for itself, and forgets the
 * layouts that it laid out with them. Pixi makes each one afresh when a
 * test next asks for it, holding only that test's glyphs, in the order
 * that it asks for them. So the test's image doesn't depend on the tests
 * before it.
 */
function forgetBitmapFonts(): void {
    if (madeFonts.size === 0) return;
    // Destroying a font takes it out of Pixi's cache, and out of the set.
    for (const font of [...madeFonts]) font.destroy();
    BitmapFontManager.measureCache.clear();
}

// This runs as the module loads, which is before any test draws, so that
// every font that Pixi makes for itself is seen.
watchBitmapFonts();
