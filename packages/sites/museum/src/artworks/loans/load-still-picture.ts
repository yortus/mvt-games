import { ImageSource, Sprite, Texture } from 'pixi.js';
import type { Artwork, StartArtwork } from '../artwork';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Loads a picture's file, and returns how to start an artwork that shows it.
 * The file is kept from then on, as the browser received it. Each start
 * makes a texture of it, which goes when the artwork's view does.
 */
export async function loadStillPicture(url: string, { width, height }: Pick<Artwork, 'width' | 'height'>): Promise<StartArtwork> {
    const image = new Image();
    image.src = url;
    await image.decode();
    return () => {
        const texture = new Texture({ source: new ImageSource({ resource: image, autoGenerateMipmaps: true }) });
        const view = new Sprite({ texture, width, height });
        view.on('destroyed', () => texture.destroy(true));
        return { view, controls: [] };
    };
}
