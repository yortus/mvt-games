import type { Container } from 'pixi.js';
import type { ViewSettings } from '../browser';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** A project's options for every `pixiTest`. */
export interface PixiViewsOptions {
    /**
     * Prepares a view after its pose returns it, and before its image is
     * taken. A view that writes its state to its display objects in a
     * separate step, such as a refresh, does that step here.
     */
    readonly prepare?: (view: Container) => void;
    /** Disposes of a view after its image is taken. By default, it is Pixi's `destroy({ children: true })`. */
    readonly dispose?: (view: Container) => void;
    /**
     * Whether the views are pixel art, for each test whose options don't
     * say. A project whose views are mostly pixel art sets `true` here, and
     * a test of a smooth view says `pixelArt: false`. The default is `false`.
     * See `PixiImageOptions.pixelArt` for what it means for the image.
     */
    readonly pixelArt?: boolean;
    /** The background of each test whose options don't set one, as a number such as `0x202024` or a CSS colour. */
    readonly background?: number | string;
}

/** A project's settings for its Pixi views, as `pixiViews()` returns them. */
export interface PixiViewSettings extends PixiViewsOptions, ViewSettings {
    readonly renderer: 'pixi';
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns the project's settings for its Pixi views, which `pixiTest` uses.
 * List them in `vsnap.config.ts`:
 *
 * ```ts
 * export default defineVsnapConfig({ views: [pixiViews({ pixelArt: true })] });
 * ```
 */
export function pixiViews(options: PixiViewsOptions = {}): PixiViewSettings {
    return { ...options, renderer: 'pixi' };
}
