import { BitmapText, TextureSource } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import type { CanvasImage } from '../../browser';
import { createPixiDefinition } from '../pixi-test';

// Pixi makes a bitmap font for each family that BitmapText asks for, and
// keeps it. Its glyphs are packed in the order they're asked for, and small
// text is drawn from a mipmap that blends each glyph with its neighbours.
// v-snap destroys those fonts before each pose, so text that one test
// asked for first can't change the next test's image. Verdana and Tahoma
// are both drawn in the sans-serif test font, so their images match.
it('draws BitmapText the same, whatever BitmapText an earlier test drew', async () => {
    const definition = createPixiDefinition();
    const drawDigits = async (fontFamily: string, text = '1 2 5 10 25 100'): Promise<Uint8Array> => {
        definition.beforePose?.({});
        const view = new BitmapText({ text, style: { fontFamily, fontSize: 17.5, fill: 0xffffff } });
        view.position.set(0.3, 0.6);
        try {
            return (await definition.draw(view, { width: 160, height: 30, maxPixels: 500_000 }) as CanvasImage).pixels;
        }
        finally {
            view.destroy();
        }
    };
    await drawDigits('Verdana', 'Letters first: ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    const afterLetters = await drawDigits('Verdana');
    const fresh = await drawDigits('Tahoma');
    expect(afterLetters).toEqual(fresh);
});

describe("a Pixi test's options", () => {
    /** Returns how the textures of a pose are sampled, given the project's option and the test's. */
    const findScaleMode = (project: boolean | undefined, test: boolean | undefined): string | undefined => {
        createPixiDefinition({ pixelArt: project }).beforePose?.({ pixelArt: test });
        return TextureSource.defaultOptions.scaleMode;
    };

    it("use the project's where the test leaves them out, and are smooth where both do", () => {
        expect(findScaleMode(true, undefined)).toBe('nearest');
        expect(findScaleMode(undefined, undefined)).toBe('linear');
    });

    it("override the project's", () => {
        expect(findScaleMode(true, false)).toBe('linear');
        expect(findScaleMode(false, true)).toBe('nearest');
    });
});
