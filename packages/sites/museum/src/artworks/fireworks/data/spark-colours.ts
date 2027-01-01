// The colours of the metals that a shell is packed with. A hue from 0 to 1
// picks one of them.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** Strontium, gold from iron and charcoal, barium, copper, and strontium with copper. */
export const SPARK_COLOURS: readonly number[] = [0xff4a3d, 0xffb84d, 0x6dff7a, 0x5b8cff, 0xd76bff];

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

export function findSparkColour(hue: number): number {
    return SPARK_COLOURS[Math.min(SPARK_COLOURS.length - 1, Math.floor(hue * SPARK_COLOURS.length))];
}
