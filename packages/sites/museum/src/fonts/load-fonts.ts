import { SIGN_FONT, TEXT_FONT } from './font-families';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Loads the museum's fonts. The signs and labels are drawn once, as the museum
 * opens, so the fonts have to be there first. If one can't be loaded, the
 * museum opens anyway, with the visitor's own fonts in its place.
 */
export async function loadFonts(): Promise<void> {
    await Promise.allSettled([`16px ${SIGN_FONT}`, `16px ${TEXT_FONT}`, `600 16px ${TEXT_FONT}`].map((font) => document.fonts.load(font)));
}
