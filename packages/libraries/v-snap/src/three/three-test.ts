import { type Material, Object3D } from 'three';
import { type CanvasTest, type CanvasTestDefinition, createConfiguredTest } from '../browser';
import { drawThreeImage, type ThreeImageOptions } from './three-image';
import type { ThreeViewSettings, ThreeViewsOptions } from './three-views';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Declares a visual test of a three.js view. The pose returns the view, which
 * is any three.js object. A three.js view doesn't have bounds to frame it by,
 * so each test sets the image's size and the camera. v-snap draws the view
 * with the test's options and the project's (`threeViews` in
 * `vsnap.config.ts`), and compares the actual image with its reference image.
 * By default, the reference is
 * `<the test file's stem>.<describe blocks>-<name>.png`, beside the test file.
 *
 * ```ts
 * threeTest('a ship', { width: 320, height: 240, camera: createCamera }, () => ShipView());
 * ```
 */
export const threeTest: CanvasTest<Object3D, ThreeImageOptions> = createConfiguredTest('three', (settings: ThreeViewSettings | undefined) => createThreeDefinition(settings));

/**
 * Creates what `threeTest` does with its views, from the project's options
 * for them. A test's own options override the project's.
 */
export function createThreeDefinition(settings: ThreeViewsOptions = {}): CanvasTestDefinition<Object3D, ThreeImageOptions> {
    return {
        viewName: 'a three.js object',
        isView: (value) => value instanceof Object3D,
        prepare: settings.prepare,
        draw: (view, options) => drawThreeImage(view, { ...options, background: options.background ?? settings.background, scene: options.scene ?? settings.scene }),
        dispose: settings.dispose ?? disposeObject,
        blankHint: 'Is the camera looking at it, and is it lit?',
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Removes a three.js object from its parent, and disposes of every geometry
 * and material under it: of meshes, lines, points and sprites. It leaves
 * textures alone, since tests often share them.
 */
function disposeObject(root: Object3D): void {
    root.removeFromParent();
    root.traverse((object) => {
        const drawn = object as { geometry?: { dispose?: () => void }; material?: Material | Material[] };
        drawn.geometry?.dispose?.();
        const materials = drawn.material === undefined ? [] : Array.isArray(drawn.material) ? drawn.material : [drawn.material];
        for (let i = 0; i < materials.length; i++) materials[i].dispose();
    });
}
