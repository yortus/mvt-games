import type { Container } from 'pixi.js';
import { createConfiguredFilmstrip, type FilmstripFunction } from '../browser';
import type { PixiImageOptions } from './pixi-image';
import { createPixiDefinition } from './pixi-test';
import type { PixiViewSettings } from './pixi-views';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** How a filmstrip draws its frames. A view's bounds change as it moves, so the frames need a size of their own. */
export interface PixiFilmstripOptions extends PixiImageOptions {
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Declares a filmstrip of a Pixi view, for the `v-snap draw` command, which
 * lays its frames out on a sheet. The pose returns the view, and an `advance`
 * function that moves time on. The project's options for its views
 * (`pixiViews` in `vsnap.config.ts`) apply, and `prepare` runs before each
 * image.
 *
 * ```ts
 * pixiFilmstrip('the pull', { width: 240, height: 300, frames: 12, everyMs: 64 }, () => {
 *     const lever = createLever();
 *     return { view: lever, advance: (deltaMs) => lever.step(deltaMs) };
 * });
 * ```
 */
export const pixiFilmstrip: FilmstripFunction<Container, PixiFilmstripOptions> = createConfiguredFilmstrip('pixi', (settings: PixiViewSettings | undefined) => createPixiDefinition(settings));
