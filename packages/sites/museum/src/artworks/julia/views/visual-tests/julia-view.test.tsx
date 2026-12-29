import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createJuliaModel, type JuliaPalette } from '../../models';
import { JuliaView } from '../julia-view';

// A quarter of its size on the wall, since the test's renderer works out every pixel on the CPU
const WIDTH = 160;
const HEIGHT = 120;

canvasTest('drifting', () => createJulia('ember'));
canvasTest('in ice', () => createJulia('ice'));

// Dragged somewhere else, with a ring at the shape number
canvasTest('held in moss', () => createJulia('moss', { x: -0.4, y: 0.6 }));

function createJulia(palette: JuliaPalette, held?: { readonly x: number; readonly y: number }): ReturnType<typeof JuliaView> {
    const model = createJuliaModel({ random: createRandom({ seed: 1 }) });
    model.palette = palette;
    if (held !== undefined) model.holdShapeAt(held.x, held.y);
    return JuliaView({ model, width: WIDTH, height: HEIGHT });
}
