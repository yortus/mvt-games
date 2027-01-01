// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Tells a tap of a key from a hold. A hold counts from the moment the key
 * goes down, so whatever it does starts at once. If the key comes up again
 * soon, with nothing done meanwhile, it was a tap after all.
 */
export interface TapOrHoldViewModel {
    readonly isHeld: boolean;
    /** The key went down, or came up. */
    readonly setHeld: (isHeld: boolean) => void;
    /** The visitor did something with the hold, so it can't be a tap any more. */
    readonly use: () => void;
    /** Times the hold. */
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TapOrHoldViewModelOptions {
    /** The key was tapped. It's called as the key comes up, between frames. */
    readonly onTapped: () => void;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How long a key can stay down and still be tapped. */
export const TAP_MS = 250;

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTapOrHoldViewModel({ onTapped }: TapOrHoldViewModelOptions): TapOrHoldViewModel {
    let isHeld = false;
    let isUsed = false;
    let heldMs = 0;
    return {
        get isHeld() {
            return isHeld;
        },
        setHeld(value) {
            if (value === isHeld) return;
            isHeld = value;
            if (!isHeld) {
                if (!isUsed && heldMs <= TAP_MS) onTapped();
                return;
            }
            isUsed = false;
            heldMs = 0;
        },
        use() {
            isUsed = true;
        },
        update(deltaMs) {
            if (isHeld) heldMs += deltaMs;
        },
    };
}
