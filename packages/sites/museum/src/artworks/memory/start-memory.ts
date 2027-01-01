import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { MEMORY } from './memory';
import { createMemoryModel, MEMORY_PARTS } from './models';
import { MemoryView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the town, with nothing wrong with it yet. */
export function startMemory({ random }: ArtworkOptions): ArtworkSession {
    const model = createMemoryModel({ random });
    return {
        view: MemoryView({ model, width: MEMORY.width, height: MEMORY.height }),
        controls: [
            {
                kind: 'choice', label: 'A touch disturbs', options: MEMORY_PARTS,
                index: () => model.partIndex,
                onIndexChanged: (index) => { model.partIndex = index; },
            },
            { kind: 'button', label: 'Scramble it all', onPressed: model.scramble },
            { kind: 'button', label: 'Put it right', onPressed: model.restore },
        ],
        glow: { colour: () => 0x9cc8e0, brightness: () => 1.5 },
        update: model.update,
    };
}
