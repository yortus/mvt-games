import type { ValleyFlightModel } from '../models';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the pilot sees. All five screens look through one of these, so they agree on what's where. */
export interface ValleyCamera {
    /** Where it looks, and which way is to the right and up in the picture. Each is 1 long. */
    readonly forward: Triple;
    readonly right: Triple;
    readonly up: Triple;
    /** Turns to look the way the flight faces now. */
    readonly aim: () => void;
}

export type Triple = [x: number, y: number, z: number];

/** How far the picture reaches above its middle, for something 1 unit away. */
export const VIEW_REACH = 0.46;

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createValleyCamera(flight: Pick<ValleyFlightModel, 'heading' | 'pitch' | 'bank'>): ValleyCamera {
    const forward: Triple = [0, 0, 1];
    const right: Triple = [1, 0, 0];
    const up: Triple = [0, 1, 0];
    return {
        forward,
        right,
        up,
        aim() {
            const { heading, pitch, bank } = flight;
            const sinH = Math.sin(heading);
            const cosH = Math.cos(heading);
            const sinP = Math.sin(pitch);
            const cosP = Math.cos(pitch);
            const sinB = Math.sin(bank);
            const cosB = Math.cos(bank);
            set(forward, sinH * cosP, sinP, cosH * cosP);
            // Level first, and then rolled, with the right wing down
            set(right, cosH * cosB + sinH * sinP * sinB, -cosP * sinB, -sinH * cosB + cosH * sinP * sinB);
            set(up, cosH * sinB - sinH * sinP * cosB, cosP * cosB, -sinH * sinB - cosH * sinP * cosB);
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function set(triple: Triple, x: number, y: number, z: number): void {
    triple[0] = x;
    triple[1] = y;
    triple[2] = z;
}
