import type { ArtworkSession } from '../artwork';
import { CREATURE } from './creature';
import { createCreatureModel, CREATURES } from './models';
import { CreatureView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the creatures walking. */
export function startCreature(): ArtworkSession {
    const model = createCreatureModel();
    return {
        view: CreatureView({ model, width: CREATURE.width, height: CREATURE.height }),
        controls: [
            {
                kind: 'choice', label: 'Start from', options: CREATURES.map((each) => each.name),
                index: () => model.creatureIndex,
                onIndexChanged: model.startFrom,
            },
            { kind: 'button', label: 'Clear the grid', onPressed: model.clear },
        ],
        glow: { colour: () => 0x9fd0c8, brightness: () => 1.3 },
        update: model.update,
    };
}
