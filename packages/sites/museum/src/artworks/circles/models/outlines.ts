// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** Points on the outline of each drawing, in order, as x and y from -1 to 1, with y down. */
export const STAR_OUTLINE: readonly number[] = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * 2 * Math.PI - Math.PI / 2;
    const reach = i % 2 === 0 ? 0.92 : 0.4;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach + 0.05];
}).flat();

/** A cat that sits with its back to you, its tail out to the right. */
export const CAT_OUTLINE: readonly number[] = [
    // The left ear, the top of the head, and the right ear
    -0.36, -0.50, -0.37, -0.68, -0.36, -0.90, -0.25, -0.80, -0.15, -0.72, -0.03, -0.73, 0.09, -0.72, 0.19, -0.80, 0.30, -0.90, 0.31, -0.68, 0.30, -0.50,
    // Down the cheek and the back
    0.25, -0.35, 0.16, -0.25, 0.25, -0.10, 0.35, 0.10, 0.41, 0.35, 0.42, 0.58,
    // Out along the tail, round its tip, and back
    0.54, 0.62, 0.66, 0.54, 0.70, 0.38, 0.66, 0.20, 0.67, 0.05, 0.77, 0.00, 0.85, 0.08, 0.80, 0.18, 0.84, 0.38, 0.80, 0.60, 0.67, 0.76, 0.48, 0.82,
    // Along the floor, and up the other side
    0.20, 0.84, -0.03, 0.84, -0.27, 0.84, -0.44, 0.80, -0.48, 0.60, -0.47, 0.35, -0.41, 0.10, -0.31, -0.10, -0.22, -0.25, -0.31, -0.35,
];

/** A whale that swims to the left, with its tail in the air. */
export const WHALE_OUTLINE: readonly number[] = [
    // Over the head and along the back
    -0.92, 0.10, -0.88, -0.12, -0.74, -0.30, -0.52, -0.39, -0.26, -0.39, 0.00, -0.30, 0.24, -0.15, 0.44, -0.06, 0.58, -0.12, 0.66, -0.28,
    // The two flukes of the tail
    0.60, -0.42, 0.46, -0.54, 0.44, -0.66, 0.58, -0.66, 0.70, -0.54, 0.80, -0.66, 0.94, -0.72, 0.98, -0.60, 0.90, -0.44, 0.80, -0.32,
    // Under the tail, and along the belly
    0.76, -0.08, 0.64, 0.14, 0.44, 0.30, 0.20, 0.40,
    // The flipper
    0.10, 0.44, 0.16, 0.62, 0.10, 0.74, -0.04, 0.66, -0.16, 0.48,
    // The chin
    -0.40, 0.46, -0.64, 0.42, -0.82, 0.30,
];
