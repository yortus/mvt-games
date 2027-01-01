import { inject } from 'vitest';
import type { CanvasImage } from './canvas-drawing';
import { drawLabel } from './draw-label';
import { toBase64, visualCommands } from './judge';
import { shaderCompiler } from './shader-compiler';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Sends a picture to Node, which saves it, for the `draw` command. The page
 * also draws the picture's label, and that of the picture beside it, since
 * Node has nothing to draw text with.
 */
export async function savePicture(picture: {
    /** What the picture's file is named for. */
    readonly name: string;
    /** What the sheet calls the picture: its test's name, or a frame's time. */
    readonly label: string;
    /** For a frame of a filmstrip, whether it's of a chosen moment. */
    readonly isMoment?: boolean;
    readonly testId: string;
}, image: CanvasImage): Promise<void> {
    const { name, label, isMoment } = picture;
    const beside = inject('vsnapBeside');
    await visualCommands.saveVisualPicture({
        name,
        frame: isMoment === undefined ? undefined : { label, isMoment },
        width: image.width,
        height: image.height,
        pixels: toBase64(image.pixels),
        label: drawLabel(beside === '' ? label : `${label}: now`, image.width),
        besideLabel: beside === '' ? undefined : drawLabel(`${label}: ${beside}`, image.width),
        shaderCompiler,
    }, picture.testId);
}
