/** @jsxImportSource @mvtjs/pixi-3d */

import type { Container3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MadeWhenSeenViewBindings {
    /** Whether to make the view now, if it isn't made yet. */
    readonly canMake: () => boolean;
    readonly make: () => Container3D;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A view that's made only once the visitor could see it, and then stays. Until then it's empty. */
export function MadeWhenSeenView({ canMake, make }: MadeWhenSeenViewBindings): Container3D {
    let isMade = false;
    return (
        <group
            onRefresh={(group) => {
                if (isMade || !canMake()) return;
                isMade = true;
                group.addChild(make());
            }}
        />
    );
}
