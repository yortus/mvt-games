// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface BrushworkPalette {
    readonly name: string;
    /** The bare canvas. */
    readonly ground: number;
    /** The paints, from one side of the current to the other. */
    readonly colours: readonly number[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BRUSHWORK_PALETTES: readonly BrushworkPalette[] = [
    { name: 'Clay', ground: 0xc9a27c, colours: [0x23404a, 0x3f7a7c, 0x8fb3a2, 0xf0e2c4, 0xe9b872, 0xd9743c, 0xa83a25] },
    { name: 'Orchard', ground: 0xb9b58a, colours: [0x1f3d2f, 0x3f7044, 0x86a653, 0xd9d68a, 0xf4ead0, 0xeeb4ae, 0xc85a6d] },
    { name: 'Harbour', ground: 0x8fa3ad, colours: [0x14253f, 0x24507d, 0x4f8fb0, 0xa9cfd2, 0xf2efe2, 0xf0c25a, 0xd8662f] },
];
