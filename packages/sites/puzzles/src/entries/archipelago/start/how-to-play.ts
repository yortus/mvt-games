import type { HowToPlayText } from '../../../shared';

// ---------------------------------------------------------------------------
// How to play
// ---------------------------------------------------------------------------

/** How to play Archipelago, written once, for the card in the game and for the info panel. */
export const HOW_TO_PLAY: HowToPlayText = {
    rules: [
        'Build bridges between the islands, so that every island is joined to every other, over one bridge or many. '
        + 'A bridge runs straight across or down, from island to island, and never crosses another bridge.',
        'Two islands can have one bridge between them, or two side by side. The number on an island says how many '
        + 'bridges reach it. Only one way of bridging fits every number.',
    ],
    controls: [
        { action: 'Build a bridge', inputs: ['drag'], note: 'Drag from island to island' },
        { action: 'Double or clear it', inputs: ['drag', 'tap'], note: 'Again, or tap between the islands. A third time clears it' },
        { action: 'Zoom', inputs: ['pinch', 'wheel', { button: '+' }], note: 'Pinch with two fingers, or turn the wheel' },
        { action: 'Look round', inputs: ['drag'], note: 'Drag the water, or drag with two fingers' },
        { action: 'Undo', inputs: [{ button: 'Undo' }], note: 'Takes back the last thing you did' },
    ],
    notes: [
        'A number fades once its island has all its bridges, and turns red if it has too many. Bridges that cross are '
        + 'red, and so are bridges that join a group of islands with all their bridges, cut off from the rest.',
        'Your progress on every sea is kept in this browser.',
    ],
};
