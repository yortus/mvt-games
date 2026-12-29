import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { BRUSHWORK } from './brushwork';
import { BRUSHWORK_PALETTES } from './data';
import { createBrushworkModel } from './models';
import { BrushworkView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the painting, along the current that `random` chooses. */
export function startBrushwork({ random }: ArtworkOptions): ArtworkSession {
    const model = createBrushworkModel({ random });
    return {
        view: BrushworkView({ model, width: BRUSHWORK.width, height: BRUSHWORK.height }),
        controls: [
            {
                kind: 'choice', label: 'Palette', options: BRUSHWORK_PALETTES.map((palette) => palette.name),
                index: () => model.paletteIndex,
                onIndexChanged: (index) => { model.paletteIndex = index; },
            },
            {
                kind: 'slider', label: 'Brush size', min: 0.4, max: 1.8,
                value: () => model.brushSize,
                onValueChanged: (value) => { model.brushSize = value; },
            },
            { kind: 'button', label: 'New canvas', onPressed: model.startNew },
        ],
        update: model.update,
    };
}
