import type { Object3D } from 'three';
import { createConfiguredFilmstrip, type FilmstripFunction } from '../browser';
import type { ThreeImageOptions } from './three-image';
import { createThreeDefinition } from './three-test';
import type { ThreeViewSettings } from './three-views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Declares a filmstrip of a three.js view, for the `v-snap draw` command,
 * which lays its frames out on a sheet. The pose returns the view, and an
 * `advance` function that moves time on. The project's options for its views
 * (`threeViews` in `vsnap.config.ts`) apply, and `prepare` runs before each
 * image. So does the `camera` option, which can return a camera that moves.
 */
export const threeFilmstrip: FilmstripFunction<Object3D, ThreeImageOptions> = createConfiguredFilmstrip('three', (settings: ThreeViewSettings | undefined) => createThreeDefinition(settings));
