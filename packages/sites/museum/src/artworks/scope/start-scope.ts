import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createScopeModel, HIGHEST_NOTE } from './models';
import { SCOPE } from './scope';
import { ScopeView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the oscilloscope, on the two notes that `random` chooses. */
export function startScope({ random }: ArtworkOptions): ArtworkSession {
    const model = createScopeModel({ random });
    const notes = Array.from({ length: HIGHEST_NOTE }, (_, i) => String(i + 1));
    return {
        view: ScopeView({ model, width: SCOPE.width, height: SCOPE.height }),
        controls: [
            {
                kind: 'choice', label: 'Horizontal note', options: notes,
                index: () => model.across - 1,
                onIndexChanged: (index) => { model.across = index + 1; },
            },
            {
                kind: 'choice', label: 'Vertical note', options: notes,
                index: () => model.up - 1,
                onIndexChanged: (index) => { model.up = index + 1; },
            },
            {
                kind: 'slider', label: 'Out of tune', min: 0, max: 1,
                value: () => model.detune,
                onValueChanged: (value) => { model.detune = value; },
            },
        ],
        glow: { colour: () => 0x46ff9c, brightness: () => 0.5 },
        update: model.update,
    };
}
