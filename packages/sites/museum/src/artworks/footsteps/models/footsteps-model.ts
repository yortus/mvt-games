// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How far the bars go before they come round again, in stripes. A shader draws them from this too. */
export const LOOP_STRIPES = 27;

/** Pairs of bars that slide over a striped floor, each pair always in step. The visitor can take the stripes away for as long as they like. */
export interface FootstepsModel {
    /** How strong the stripes are, from 0 for a plain grey floor to 1 for black and white. */
    contrast: number;
    /** How fast the bars go, where 1 is their usual speed. At 0 they stay still. */
    speed: number;
    /** How far the bars have gone, in stripes, from 0 to `LOOP_STRIPES`. */
    readonly travelled: number;
    /** How much of the stripes is there, from 0 while the visitor keeps them away to 1. */
    readonly presence: number;
    readonly takeStripesAway: () => void;
    readonly bringStripesBack: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFootstepsModel(): FootstepsModel {
    let travelled = 0;
    let presence = 1;
    let areStripesAway = false;
    const model: FootstepsModel = {
        contrast: 1,
        speed: 1,
        get travelled() {
            return travelled;
        },
        get presence() {
            return presence;
        },

        takeStripesAway() {
            areStripesAway = true;
        },

        bringStripesBack() {
            areStripesAway = false;
        },

        update(deltaMs) {
            travelled = (travelled + (deltaMs / STRIPE_MS) * model.speed) % LOOP_STRIPES;
            const change = deltaMs / FADE_MS;
            presence = areStripesAway ? Math.max(0, presence - change) : Math.min(1, presence + change);
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long a bar takes to cross one stripe. */
const STRIPE_MS = 620;
const FADE_MS = 450;
