import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createMandelbrotModel, type MandelbrotPalette } from '../../models';
import { MandelbrotView } from '../mandelbrot-view';

canvasTest('the whole set', () => createMandelbrot('dusk', 0));
canvasTest('part way in, in copper', () => createMandelbrot('copper', 0.6));

/** Draws it a quarter of its size on the wall, with fewer steps, since the test's renderer works out every pixel on the CPU. */
function createMandelbrot(palette: MandelbrotPalette, depth: number): ReturnType<typeof MandelbrotView> {
    const model = createMandelbrotModel({ random: createRandom({ seed: 2 }), depth });
    model.palette = palette;
    return MandelbrotView({ model, width: 160, height: 120, maxSteps: 250 });
}
