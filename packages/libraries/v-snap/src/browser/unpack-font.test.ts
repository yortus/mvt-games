import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as fontkit from 'fontkit';
import { expect, it } from 'vitest';
import { unpackFont } from './unpack-font';

const fixtures = resolve(import.meta.dirname, '../../fixtures/fonts');

/** Returns the letters' outlines and widths, from a packed variable font set to a weight. */
async function readLetters(format: 'WOFF' | 'WOFF2', weight: number): Promise<string[]> {
    const packed = new Uint8Array(readFileSync(resolve(fixtures, `fixture-flex-variable.${format.toLowerCase()}`)));
    const font = fontkit.create(Buffer.from(await unpackFont(packed, format))) as fontkit.Font;
    return font.getVariation({ wght: weight }).layout('ÉAS:7').glyphs.map((glyph) => `${glyph.advanceWidth} ${glyph.path.toSVG()}`);
}

// The two files hold one font, packed by different methods and unpacked by
// different code, so each checks the other.
it('unpacks a variable font into one that fontkit can set to any weight', async () => {
    const light = await readLetters('WOFF', 200);
    const bold = await readLetters('WOFF', 700);
    expect(await readLetters('WOFF2', 200)).toEqual(light);
    expect(await readLetters('WOFF2', 700)).toEqual(bold);
    expect(bold.filter((letter, i) => letter === light[i])).toEqual([]);
});
