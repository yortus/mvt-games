import type { Visit } from '../../../artworks';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * `waiting` for a coin, `paying` as one drops in, and `printing` as the
 * ticket slides out. The ticket then stays in the slot, while the machine
 * waits for another coin.
 */
export type TicketMachinePhase = 'waiting' | 'paying' | 'printing';

/** The machine that sells the museum's tickets, for a coin that costs nothing. */
export interface TicketMachineModel {
    readonly phase: TicketMachinePhase;
    /** How far through its phase it is, from 0 to 1. It's 0 while it waits. */
    readonly progress: number;
    /** The number of the ticket in the slot, if there is one. While the visitor pays for another, it's still the last one. */
    readonly ticket: number | undefined;
    /** Puts in a coin. It does nothing until the last ticket is out. */
    readonly putInCoin: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TicketMachineModelOptions {
    readonly visit: Pick<Visit, 'ticket' | 'hasTicket' | 'buyTicket'>;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTicketMachineModel({ visit }: TicketMachineModelOptions): TicketMachineModel {
    let phase: TicketMachinePhase = 'waiting';
    let phaseMs = 0;
    return {
        get phase() {
            return phase;
        },
        get progress() {
            return phase === 'waiting' ? 0 : phaseMs / PHASE_MS[phase];
        },
        get ticket() {
            return visit.hasTicket ? visit.ticket : undefined;
        },

        putInCoin() {
            if (phase !== 'waiting') return;
            phase = 'paying';
            phaseMs = 0;
        },

        update(deltaMs) {
            if (phase === 'waiting') return;
            phaseMs = Math.min(PHASE_MS[phase], phaseMs + deltaMs);
            if (phaseMs < PHASE_MS[phase]) return;
            phaseMs = 0;
            if (phase === 'printing') {
                phase = 'waiting';
                return;
            }
            phase = 'printing';
            visit.buyTicket();
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PHASE_MS = { paying: 900, printing: 1500 } as const;
