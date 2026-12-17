import { onTestFinished } from 'vitest';
import { canvasTest } from 'v-snap';
import { advanceTime, destroyElement, refreshView } from '@mvtjs/html';
import { SHIFT_STEP } from '../../data';
import { createDemoModel, createMultigridTiles, type DemoModel } from '../../models';
import type { ColorMode } from '../color-mode';
import { createLookViewModel, type LookViewModel } from '../look-view-model';
import type { PaletteName } from '../palette-name';
import { TileCanvasView } from '../tile-canvas-view';

canvasTest('the Penrose tiling in sunset, coloured by shape', () => pose({ palette: 'sunset', colorMode: 'shapes' }));

canvasTest('coloured by direction', () => pose({ palette: 'jewel', colorMode: 'directions' }));

canvasTest('coloured in rings', () => pose({ palette: 'lagoon', colorMode: 'rings', radius: 24 }));

canvasTest('coloured in a spiral', () => pose({ palette: 'ember', colorMode: 'spiral', radius: 24 }));

canvasTest('seven-fold, turned', () => pose({ palette: 'aurora', colorMode: 'shapes', symmetry: 7, rotation: 0.4 }));

canvasTest('twelve-fold, with wide gaps', () => pose({ palette: 'blossom', colorMode: 'shapes', symmetry: 12, gap: 0.24 }));

canvasTest('three-fold, as cubes, with no gaps', () => pose({ palette: 'ink', colorMode: 'directions', symmetry: 3, gap: 0 }));

canvasTest('away from the middle, closer in', () => pose({ palette: 'orchard', colorMode: 'rings', centreX: 40, centreY: -25, radius: 5 }));

canvasTest('half way through a dissolve, with some tiles between two places', async () => {
    const { model, look } = createDemo();
    model.scope.radius = 5;
    model.tiling.shift = 2.5 * SHIFT_STEP + 0.3125;
    await advanceTime(16, model);
    return poseDemo(model, look);
});

canvasTest('touching, at the bottom of the slider', () => {
    const { model, look } = createDemo();
    look.gridReveal = 0;
    return poseDemo(model, look);
});

canvasTest('part way back to the grids', () => {
    const { model, look } = createDemo();
    look.gridReveal = 0.5;
    return poseDemo(model, look);
});

canvasTest('nearly back, with the tiles small at their crossings', () => {
    const { model, look } = createDemo();
    look.gridReveal = 0.8;
    return poseDemo(model, look);
});

canvasTest('only the lines, at the top of the slider', () => {
    const { model, look } = createDemo();
    look.gridReveal = 1;
    return poseDemo(model, look);
});

canvasTest('the grids, with a tile picked out', () => {
    const { model, look } = createDemo();
    look.gridReveal = 0.8;
    model.tiling.pickTile(look.findDrawnTile(1, 1));
    return poseDemo(model, look);
});

canvasTest('the grids of the squares, which cross in a plain lattice', async () => {
    const { model, look } = createDemo();
    model.tiling.symmetry = 4;
    look.gridReveal = 1;
    await advanceTime(16, model);
    return poseDemo(model, look);
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface Pose {
    readonly palette: PaletteName;
    readonly colorMode: ColorMode;
    readonly symmetry?: number;
    readonly radius?: number;
    readonly rotation?: number;
    readonly gap?: number;
    readonly centreX?: number;
    readonly centreY?: number;
}

/** Returns the canvas, drawn with tiles laid as the model would lay them. */
function pose(options: Pose): HTMLCanvasElement {
    const { centreX = 0, centreY = 0, radius = 12, symmetry = 5 } = options;
    const tiles = createMultigridTiles();
    tiles.lay(symmetry, 0.1, centreX, centreY, radius * 1.3);
    return draw(TileCanvasView({
        tiles: () => tiles,
        centreX: () => centreX,
        centreY: () => centreY,
        radius: () => radius,
        rotation: () => options.rotation ?? 0,
        palette: () => options.palette,
        colorMode: () => options.colorMode,
        colorOffset: () => 0,
        gap: () => options.gap ?? 0.06,
        nextTiles: () => tiles,
        tileBlend: () => 0,
        drawBack: () => 0,
        pickedTile: () => -1,
        picturesAsked: () => 0,
    }));
}

/** A scope, and how the tiling under it looks. */
function createDemo(): { model: DemoModel; look: LookViewModel } {
    const model = createDemoModel({ seed: 1 });
    const look = createLookViewModel({ tiles: () => model.tiling.tiles, isDrifting: () => model.tiling.isDrifting });
    return { model, look };
}

/** Returns the canvas, drawn with what's under the scope as the entry shows it. */
function poseDemo(model: DemoModel, look: LookViewModel): HTMLCanvasElement {
    return draw(TileCanvasView({
        tiles: () => model.tiling.tiles,
        nextTiles: () => model.tiling.nextTiles,
        tileBlend: () => model.tiling.tileBlend,
        centreX: () => model.scope.centreX,
        centreY: () => model.scope.centreY,
        radius: () => model.scope.radius,
        rotation: () => model.scope.rotation,
        palette: () => look.palette,
        colorMode: () => look.colorMode,
        colorOffset: () => look.colorOffset,
        gap: () => look.gap,
        drawBack: () => look.drawBack,
        pickedTile: () => model.tiling.pickedTile,
        picturesAsked: () => 0,
    }));
}

/**
 * Draws the view on its canvas, and returns the canvas. The view takes its
 * size from the page's layout, so the canvas is in the page, at a fixed size,
 * until the test ends.
 */
function draw(canvas: HTMLCanvasElement): HTMLCanvasElement {
    canvas.style.width = '480px';
    canvas.style.height = '320px';
    document.body.append(canvas);
    onTestFinished(() => destroyElement(canvas));
    refreshView(canvas);
    return canvas;
}
