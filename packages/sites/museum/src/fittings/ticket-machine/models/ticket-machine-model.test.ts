import { expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createTicketMachineModel } from './ticket-machine-model';

it('sells one ticket for each coin, and takes no other coin until the ticket is out', async () => {
    let bought = 0;
    const visit = {
        ticket: 7,
        get hasTicket() {
            return bought > 0;
        },
        buyTicket: () => {
            bought++;
        },
    };
    const model = createTicketMachineModel({ visit });
    model.putInCoin();
    expect(bought).toBe(0);
    while (model.phase !== 'waiting') {
        model.putInCoin();
        await advanceTime(100, model);
    }
    expect(bought).toBe(1);
    expect(model.ticket).toBe(7);

    model.putInCoin();
    expect(model.phase).toBe('paying');
});
