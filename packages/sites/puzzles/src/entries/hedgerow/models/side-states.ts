// What is known of a side, as a solver or a player has it, kept as a small
// number in a typed array: not yet known, hedged, or crossed out, which
// means the hedge doesn't run there.

export const UNKNOWN = 0;
export const HEDGE = 1;
export const CROSS = 2;
