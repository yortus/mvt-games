// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The outline of a tree's leaf. The leaf is 1 long, from its stalk at 0 to its tip at 1. */
export interface LeafShape {
    readonly tree: string;
    /** How far the leaf reaches to each side of its middle, at a place along it. */
    readonly halfWidthAt: (along: number) => number;
    /** How far apart the side veins leave the middle one, and how steeply, in radians from straight up. */
    readonly sideVeinGap: number;
    readonly sideVeinAngle: number;
}

export const LEAF_SHAPES: readonly LeafShape[] = [
    {
        tree: 'Beech',
        halfWidthAt: (along) => 0.31 * bulge(along, 0.85, 0.8) * (1 + 0.012 * Math.cos(along * 75)),
        sideVeinGap: 0.083,
        sideVeinAngle: 0.86,
    },
    {
        tree: 'Oak',
        halfWidthAt: (along) => 0.29 * bulge(along, 1.35, 0.7) * (0.75 + 0.25 * Math.tanh(1.7 * Math.cos((along - 0.09) * 2 * Math.PI * 4.6))),
        sideVeinGap: 0.2174,
        sideVeinAngle: 0.92,
    },
    {
        tree: 'Poplar',
        halfWidthAt: (along) => 0.40 * bulge(along, 0.52, 1.05) * (1 + 0.03 * Math.cos(along * 60)),
        sideVeinGap: 0.12,
        sideVeinAngle: 1,
    },
];

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Rises from 0 at the stalk to 1, and falls to 0 at the tip. A `lean` under 1 puts the widest part nearer the stalk. */
function bulge(along: number, lean: number, roundness: number): number {
    if (along <= 0 || along >= 1) return 0;
    return Math.sin(Math.PI * along ** lean) ** roundness;
}
