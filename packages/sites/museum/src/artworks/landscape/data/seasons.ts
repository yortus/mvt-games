// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The paints for one season. */
export interface Season {
    readonly name: string;
    /** What the canvas is covered with before the first stroke. */
    readonly ground: number;
    readonly skyHigh: number;
    readonly skyLow: number;
    readonly cloud: number;
    readonly farHills: number;
    readonly nearHills: number;
    /** The fields, each of which has one of these. */
    readonly fields: readonly number[];
    readonly meadow: number;
    readonly leafLight: number;
    readonly leafDark: number;
    readonly trunk: number;
    readonly roof: number;
    readonly wall: number;
    /** The flowers in the grass, or what's there instead. */
    readonly flowers: number;
    /** How thick the leaves are, from 0 for a bare tree to 1. */
    readonly leafiness: number;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SEASONS: readonly Season[] = [
    {
        name: 'Spring', ground: 0xb98d62, skyHigh: 0x6fa9cf, skyLow: 0xe6ecd9, cloud: 0xfffaf0, farHills: 0x8fb0b5, nearHills: 0x7fa668,
        fields: [0x9cc062, 0xc9d37a, 0x7fae55, 0xe5d472], meadow: 0x6fa348, leafLight: 0xf6c9d2, leafDark: 0xc97f98, trunk: 0x5b4638,
        roof: 0xb65a3c, wall: 0xf4ead6, flowers: 0xfdf3b8, leafiness: 0.92,
    },
    {
        name: 'Summer', ground: 0xc08a50, skyHigh: 0x3d8ac4, skyLow: 0xcfe6ea, cloud: 0xffffff, farHills: 0x6f93b0, nearHills: 0x55824f,
        fields: [0xe3bd4c, 0x86a946, 0xd2a63c, 0x5f933f], meadow: 0x4f8a35, leafLight: 0x86b04a, leafDark: 0x24502f, trunk: 0x4a382c,
        roof: 0xc04a30, wall: 0xf7efdc, flowers: 0xe0483c, leafiness: 1,
    },
    {
        name: 'Autumn', ground: 0x8f5a38, skyHigh: 0x7f95ac, skyLow: 0xf3dcae, cloud: 0xfbeed6, farHills: 0x8d86a2, nearHills: 0x9a7f4b,
        fields: [0xb98a45, 0x8d6b3a, 0xd3a452, 0x7f7f42], meadow: 0xa08a3e, leafLight: 0xf0a035, leafDark: 0xa8371f, trunk: 0x3d2d26,
        roof: 0x7d3a30, wall: 0xf0e0c2, flowers: 0xd9682a, leafiness: 0.85,
    },
    {
        name: 'Winter', ground: 0x9a8f98, skyHigh: 0x8fa5bd, skyLow: 0xf6dfcf, cloud: 0xf1ece8, farHills: 0xa9b4cb, nearHills: 0xcdd6e2,
        fields: [0xe9edf2, 0xdbe3ee, 0xf4f2ee, 0xcfd9e8], meadow: 0xeef1f5, leafLight: 0xdfe6ee, leafDark: 0x7b7a90, trunk: 0x3b3138,
        roof: 0xaebbd2, wall: 0xb9764a, flowers: 0xa9875f, leafiness: 0.42,
    },
];
