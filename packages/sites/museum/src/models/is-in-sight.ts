import { FIELD_OF_VIEW, type HungArtwork } from '../data';
import type { Gaze } from './find-artwork-looked-at';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Whether any of an artwork could be in the visitor's view, going by where
 * they look and the view's shape. It counts the artwork's label and controls,
 * and its reflection, if the floor shows one. It doesn't look for walls in
 * the way. `viewAspect` is how wide the view is for its height.
 */
export function isInSight({ area, isReflected, middleHeight }: HungArtwork, { x, y, z, heading, pitch }: Gaze, viewAspect: number): boolean {
    const cosHeading = Math.cos(heading);
    const sinHeading = Math.sin(heading);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);
    const top = area.y + area.height / 2;
    // A floor shows a picture as far below it as the picture is above
    const foot = area.y - area.height / 2 - (isReflected ? 2 * middleHeight : 0);
    let behind = 0;
    let pastLeft = 0;
    let pastRight = 0;
    let pastTop = 0;
    let pastFoot = 0;
    for (let corner = 0; corner < 4; corner++) {
        const along = corner % 2 === 0 ? -area.width / 2 : area.width / 2;
        const dx = area.x + area.rightX * along - x;
        const dy = (corner < 2 ? top : foot) - y;
        const dz = area.z + area.rightZ * along - z;
        // How far ahead of the visitor the corner is, and how far to the right of the middle of their view and above it
        const level = dx * cosHeading + dz * sinHeading;
        const ahead = level * cosPitch + dy * sinPitch;
        const right = dz * cosHeading - dx * sinHeading;
        const up = dy * cosPitch - level * sinPitch;
        const halfHeight = ahead * HALF_VIEW;
        const halfWidth = halfHeight * viewAspect;
        if (ahead <= 0) behind++;
        if (right < -halfWidth) pastLeft++;
        if (right > halfWidth) pastRight++;
        if (up > halfHeight) pastTop++;
        if (up < -halfHeight) pastFoot++;
    }
    // It's out of sight only if every corner is past the same edge
    return behind < 4 && pastLeft < 4 && pastRight < 4 && pastTop < 4 && pastFoot < 4;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the view reaches above its middle, a metre ahead. */
const HALF_VIEW = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
