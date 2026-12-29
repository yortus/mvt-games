import type { ArtworkOptions, ArtworkSession } from '../../artworks';
import { createTicketMachineModel } from './models';
import { TicketMachineView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

export function startTicketMachine({ visit }: ArtworkOptions): ArtworkSession {
    const model = createTicketMachineModel({ visit });
    return {
        view: TicketMachineView({ model }),
        // It has no panel beside it, so this is for the keys and a gamepad
        controls: [{ kind: 'button', label: 'Put in a coin', onPressed: model.putInCoin }],
        update: model.update,
    };
}
