import { Container, Graphics, Text } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import type { TicketMachineModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TicketMachineViewBindings {
    /** A fixed value. The view reads all of it, and a press puts in a coin. */
    readonly model: TicketMachineModel;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the ticket machine's front: a coin to press, the slot that it drops into, and the ticket sliding out below. */
export function TicketMachineView({ model }: TicketMachineViewBindings): Container {
    const front = drawFront(new Graphics());
    const number = createText('', TICKET_WIDTH / 2, 82, 62, INK);
    const ticket = new Container({
        x: (WIDTH - TICKET_WIDTH) / 2,
        children: [drawTicket(new Graphics()), createText('ADMIT ONE', TICKET_WIDTH / 2, 30, 24, INK), number, createText('Museum number', TICKET_WIDTH / 2, 131, 17, INK)],
    });
    // The ticket shows only below its slot
    const window = new Graphics().rect(0, SLOT_Y, WIDTH, HEIGHT - SLOT_Y).fill(0xffffff);
    const ticketWindow = new Container({ children: [ticket, window], mask: window });
    const coin = drawCoin(new Graphics());
    const view: Container = new Container({
        children: [
            front,
            createText('TICKETS', WIDTH / 2, 52, 44, BRASS),
            createText('Press the coin', 148, 142, 27, CREAM),
            createText('to pay', 148, 176, 27, CREAM),
            ticketWindow,
            // Over the ticket, so that it comes out from under the slot's lip
            new Graphics().roundRect((WIDTH - TICKET_WIDTH) / 2 - 16, SLOT_Y - 12, TICKET_WIDTH + 32, 16, 6).fill(BRASS),
            coin,
        ],
    });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: model.putInCoin });
    setRefresh(view, () => {
        const { phase, progress } = model;
        refreshCoin(phase === 'paying' ? progress : 0, phase === 'printing');
        // As the visitor pays for another, the last ticket drops away
        const out = phase === 'printing' ? 1 - (1 - progress) ** 2 : 1;
        const dropped = phase === 'paying' ? progress ** 2 * 3 : 0;
        ticket.visible = model.ticket !== undefined;
        ticket.y = SLOT_Y + (out - 1) * TICKET_HEIGHT + dropped * TICKET_HEIGHT;
        number.text = String(model.ticket ?? '');
    });
    return view;

    /** Moves the coin up to its slot, turns it edge on, and hides it once it's in. */
    function refreshCoin(progress: number, isIn: boolean): void {
        const lift = Math.min(1, progress / 0.6);
        const drop = Math.max(0, (progress - 0.6) / 0.4);
        coin.visible = !isIn && drop < 1;
        coin.position.set(COIN_X, COIN_Y + (COIN_SLOT_Y - COIN_Y) * lift * lift * (3 - 2 * lift));
        coin.scale.x = 1 - 0.86 * lift;
        coin.scale.y = 1 - drop;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const WIDTH = 420;
const HEIGHT = 540;
/** Where the coin waits, and the slot above it. */
const COIN_X = 324;
const COIN_Y = 238;
const COIN_SLOT_Y = 146;
/** Where the ticket slides out. */
const SLOT_Y = 318;
const TICKET_WIDTH = 270;
const TICKET_HEIGHT = 156;

const ENAMEL = 0x1d4a45;
const BRASS = 0xd9b36a;
const CREAM = 0xf6efdc;
const INK = 0x2b2c30;

function drawFront(front: Graphics): Graphics {
    front.rect(0, 0, WIDTH, HEIGHT).fill(ENAMEL);
    front.roundRect(14, 14, WIDTH - 28, HEIGHT - 28, 16).stroke({ color: BRASS, width: 4 });
    front.rect(44, 88, WIDTH - 88, 2).fill(BRASS);
    // The coin's slot, in its plate, and the dish that it waits in
    front.roundRect(COIN_X - 34, COIN_SLOT_Y - 42, 68, 84, 10).fill(BRASS);
    front.roundRect(COIN_X - 5, COIN_SLOT_Y - 30, 10, 60, 5).fill(INK);
    front.circle(COIN_X, COIN_Y, 42).fill(0x133430);
    // The tray that the ticket hangs over
    return front.roundRect(40, SLOT_Y, WIDTH - 80, HEIGHT - SLOT_Y - 34, 10).fill(0x133430);
}

function drawCoin(coin: Graphics): Graphics {
    return coin.circle(0, 0, 32).fill(0xe8b83e).circle(0, 0, 25).stroke({ color: 0xa87a1c, width: 3 }).star(0, 0, 5, 14, 6).fill(0xa87a1c);
}

function drawTicket(ticket: Graphics): Graphics {
    ticket.rect(0, 0, TICKET_WIDTH, TICKET_HEIGHT).fill(CREAM);
    ticket.rect(12, 12, TICKET_WIDTH - 24, TICKET_HEIGHT - 24).stroke({ color: 0xc2492f, width: 3 });
    // Where it was torn from the next one
    for (let x = 7; x < TICKET_WIDTH; x += 16) ticket.circle(x + 1, TICKET_HEIGHT, 5).fill(0x133430);
    return ticket;
}

function createText(text: string, x: number, y: number, fontSize: number, fill: number): Text {
    return new Text({ text, x, y, anchor: 0.5, resolution: 2, style: { fontFamily: 'Georgia, \'Times New Roman\', serif', fontSize, fontWeight: '700', fill, align: 'center' } });
}
