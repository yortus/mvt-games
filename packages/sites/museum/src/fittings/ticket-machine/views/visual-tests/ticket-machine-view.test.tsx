import { pixiTest } from 'v-snap/pixi';
import type { TicketMachineModel } from '../../models';
import { TicketMachineView } from '../ticket-machine-view';

pixiTest('waiting for a coin', () => createMachine({}));
pixiTest('with the coin going in', () => createMachine({ phase: 'paying', progress: 0.75 }));
pixiTest('printing', () => createMachine({ phase: 'printing', progress: 0.4, ticket: 4217 }));
pixiTest('with a ticket out', () => createMachine({ ticket: 4217 }));

function createMachine(state: Partial<TicketMachineModel>): ReturnType<typeof TicketMachineView> {
    return TicketMachineView({ model: { phase: 'waiting', progress: 0, ticket: undefined, putInCoin: () => {}, update: () => {}, ...state } });
}
