// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns when a light flashed for the fourth time in one second, in
 * milliseconds. More than three flashes in a second can bring on a seizure,
 * so an artwork that lights a dark room must never do it. A flash is a rise
 * and then a fall, each of at least a tenth of full brightness, as the
 * guidelines for web pages have it.
 */
export function listCrowdedFlashes(brightnesses: readonly number[], stepMs: number): number[] {
    const flashes: number[] = [];
    let isRising = true;
    /** The highest it has been as it rises, or the lowest as it falls. */
    let turn = brightnesses[0];
    brightnesses.forEach((brightness, i) => {
        if (isRising ? brightness < turn - LEAST_CHANGE : brightness > turn + LEAST_CHANGE) {
            if (isRising) flashes.push(i * stepMs);
            isRising = !isRising;
            turn = brightness;
        }
        else turn = isRising ? Math.max(turn, brightness) : Math.min(turn, brightness);
    });
    return flashes.filter((at, i) => i >= 3 && at - flashes[i - 3] < 1000);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LEAST_CHANGE = 0.1;
