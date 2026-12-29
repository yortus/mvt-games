// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface MarblingPalette {
    readonly name: string;
    /** The bath, where there's no paint. */
    readonly bath: number;
    /** The five paints that are dropped onto it. */
    readonly paints: readonly number[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MARBLING_PALETTES: readonly MarblingPalette[] = [
    { name: 'Library', bath: 0xe9dcc2, paints: [0x1d3a5f, 0xb5372b, 0xe8b64c, 0xf6efdf, 0x3f7568] },
    { name: 'Peacock', bath: 0xdfe5d8, paints: [0x0e3f4f, 0x1f8a8c, 0xe8d9a8, 0x7c2f5a, 0xe0843a] },
    { name: 'Slate', bath: 0xe4dfd6, paints: [0x22262d, 0x6c7681, 0xf7f3ea, 0xb98a55, 0xa7b3b6] },
];
