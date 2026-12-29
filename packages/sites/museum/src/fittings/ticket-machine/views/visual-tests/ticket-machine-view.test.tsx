import { canvasTest } from 'v-snap';
import type { TicketMachineModel } from '../../models';
import { TicketMachineView } from '../ticket-machine-view';

canvasTest('waiting for a coin', () => createMachine({}));
canvasTest('with the coin going in', () => createMachine({ phase: 'paying', progress: 0.75 }));
canvasTest('printing', () => createMachine({ phase: 'printing', progress: 0.4, ticket: 4217 }));
canvasTest('with a ticket out', () => createMachine({ ticket: 4217 }));

function createMachine(state: Partial<TicketMachineModel>): ReturnType<typeof TicketMachineView> {
    return TicketMachineView({ model: { phase: 'waiting', progress: 0, ticket: undefined, putInCoin: () => {}, update: () => {}, ...state } });
}
