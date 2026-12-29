import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { MANDELBROT } from './mandelbrot';
import { createMandelbrotModel, MANDELBROT_PALETTES } from './models';
import { MandelbrotView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the Mandelbrot set, falling toward a place on its edge that `random` chooses. */
export function startMandelbrot({ random }: ArtworkOptions): ArtworkSession {
    const model = createMandelbrotModel({ random });
    return {
        view: MandelbrotView({ model, width: MANDELBROT.width, height: MANDELBROT.height }),
        controls: [
            {
                kind: 'slider', label: 'Speed', min: 0, max: 3,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            {
                kind: 'choice', label: 'Colours', options: ['Dusk', 'Copper', 'Reef'],
                index: () => MANDELBROT_PALETTES.indexOf(model.palette),
                onIndexChanged: (index) => { model.palette = MANDELBROT_PALETTES[index]; },
            },
            { kind: 'button', label: 'Another view', onPressed: model.fallElsewhere },
        ],
        update: model.update,
    };
}
