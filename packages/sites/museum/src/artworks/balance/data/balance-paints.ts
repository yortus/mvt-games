// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface BalancePaint {
    readonly colour: number;
    /** How much it weighs on the eye, for its size. */
    readonly weight: number;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** From the lightest to the heaviest. */
export const BALANCE_PAINTS: readonly BalancePaint[] = [
    { colour: 0xf3e9d5, weight: 0.10 },
    { colour: 0xe9cfb2, weight: 0.22 },
    { colour: 0xe3ad3f, weight: 0.50 },
    { colour: 0xe8785a, weight: 0.70 },
    { colour: 0x2f8481, weight: 0.85 },
    { colour: 0x2a2b45, weight: 1.15 },
];
