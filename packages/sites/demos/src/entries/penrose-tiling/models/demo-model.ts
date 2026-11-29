import { createScopeModel, type ScopeModel } from './scope-model';
import { createTilingModel, type TilingModel } from './tiling-model';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The demo's top-level model: a tiling, and the scope looking at it. Neither
 * knows about the other. Each tick, the demo moves both on, then tells the
 * tiling where the scope is looking, so that the tiles are always there to be
 * seen.
 */
export interface DemoModel {
    /** What's under the scope. */
    readonly tiling: TilingModel;
    /** What's looking at it. */
    readonly scope: ScopeModel;
    /** Moves the tiling and the scope on by `deltaMs`, and lays the tiles again if they need it. */
    update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** Options for creating a {@link DemoModel}. */
export interface DemoModelOptions {
    /**
     * Seed for the random numbers that pick a random tiling. The same seed
     * gives the same tilings. Absent, it's 1, so a test sees the same tilings
     * each time.
     */
    readonly seed?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the demo with the scope at the middle of the Penrose tiling, and the tiles it sees already laid. */
export function createDemoModel(options: DemoModelOptions): DemoModel {
    const tiling = createTilingModel(options);
    const scope = createScopeModel();
    layTilesUnderScope();

    return {
        get tiling() { return tiling; },
        get scope() { return scope; },
        update(deltaMs) {
            tiling.update(deltaMs);
            scope.update(deltaMs);
            layTilesUnderScope();
        },
    };

    function layTilesUnderScope(): void {
        tiling.layTilesOver(scope.centreX, scope.centreY, scope.radius);
    }
}
