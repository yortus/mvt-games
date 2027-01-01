// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** How much red, green and blue light each paint takes out of what the paper sends back, where 1 is a full wash. */
export const WATERCOLOURS = {
    petals: [
        [0.10, 0.92, 0.42], // rose
        [0.16, 0.62, 0.10], // orchid
        [0.62, 0.52, 0.05], // violet
        [0.04, 0.55, 0.92], // orange
        [0.95, 0.42, 0.08], // blue
    ],
    leaves: [
        [0.72, 0.24, 0.80], // sap green
        [0.88, 0.36, 0.52], // blue green
    ],
    heart: [0.10, 0.36, 1.05],
} as const;
