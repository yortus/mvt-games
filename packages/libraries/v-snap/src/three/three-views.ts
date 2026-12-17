import type { Object3D } from 'three';
import type { ViewSettings } from '../browser';
import type { ThreeImageOptions } from './three-image';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** A project's options for every `threeTest`. */
export interface ThreeViewsOptions {
    /** Prepares a view after its pose returns it, and before its image is taken. */
    readonly prepare?: (view: Object3D) => void;
    /**
     * Disposes of a view after its image is taken. By default, it removes
     * the view from its parent, and disposes of every geometry and material
     * under it.
     */
    readonly dispose?: (view: Object3D) => void;
    /** The colour behind each view whose test's options don't set one, where the scene sets no background, as a number such as `0x202024` or a CSS colour. */
    readonly background?: number | string;
    /** Dresses the scene, for each test whose options don't, as `ThreeImageOptions.scene` says. */
    readonly scene?: ThreeImageOptions['scene'];
}

/** A project's settings for its three.js views, as `threeViews()` returns them. */
export interface ThreeViewSettings extends ThreeViewsOptions, ViewSettings {
    readonly renderer: 'three';
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns the project's settings for its three.js views, which `threeTest`
 * uses. List them in `vsnap.config.ts`:
 *
 * ```ts
 * export default defineVsnapConfig({ views: [threeViews({ scene: dressScene })] });
 * ```
 */
export function threeViews(options: ThreeViewsOptions = {}): ThreeViewSettings {
    return { ...options, renderer: 'three' };
}
