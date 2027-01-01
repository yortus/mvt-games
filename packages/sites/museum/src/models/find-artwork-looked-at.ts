import { type HungArtwork, REACH } from '../data';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** Where someone's eyes are, and the way they look. */
export interface Gaze {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly heading: number;
    /** How far up they look, in radians, or down for less than 0. */
    readonly pitch: number;
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns the artwork that someone looks at, if it's within reach. Looking
 * at its label or its controls counts, and so does looking just past its
 * edge.
 */
export function findArtworkLookedAt(artworks: readonly HungArtwork[], { x, y, z, heading, pitch }: Gaze): HungArtwork | undefined {
    const lookX = Math.cos(heading) * Math.cos(pitch);
    const lookY = Math.sin(pitch);
    const lookZ = Math.sin(heading) * Math.cos(pitch);
    let found: HungArtwork | undefined;
    let nearest = REACH;
    for (let i = 0; i < artworks.length; i++) {
        const { area } = artworks[i];
        // How far out from the wall they are, and how directly they look toward it
        const out = (x - area.x) * area.normalX + (z - area.z) * area.normalZ;
        const toward = -(lookX * area.normalX + lookZ * area.normalZ);
        if (out <= 0 || toward <= 0) continue;
        const distance = out / toward;
        if (distance > nearest) continue;
        const across = (x + lookX * distance - area.x) * area.rightX + (z + lookZ * distance - area.z) * area.rightZ;
        const up = y + lookY * distance - area.y;
        if (Math.abs(across) > area.width / 2 + SIDE_MARGIN || Math.abs(up) > area.height / 2 + TOP_MARGIN) continue;
        nearest = distance;
        found = artworks[i];
    }
    return found;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far past an artwork's edge still counts. More above and below, since a visitor who turns with the keys or a drag seldom looks up or down. */
const SIDE_MARGIN = 0.12;
const TOP_MARGIN = 0.4;
