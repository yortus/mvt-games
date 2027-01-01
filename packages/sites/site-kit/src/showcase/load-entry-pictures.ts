import { Assets, type Texture } from 'pixi.js';
import type { ArcadeEntry } from '../entry-types';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Loads the picture of each entry, in the same order, for a showcase to draw
 * on its screens and walls. Pixi keeps them, so loading them again is quick.
 *
 * The pictures are always smoothed as they shrink. By default, Pixi uses
 * whatever the last entry set, which after a pixel-art game is no smoothing.
 */
export function loadEntryPictures(entries: readonly ArcadeEntry[]): Promise<Texture[]> {
    return Promise.all(entries.map((entry) => Assets.load<Texture>({ src: entry.thumbnail, data: { scaleMode: 'linear' } })));
}
