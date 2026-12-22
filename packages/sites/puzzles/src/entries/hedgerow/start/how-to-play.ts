import type { HowToPlayText } from '../../../shared';

// ---------------------------------------------------------------------------
// How to play
// ---------------------------------------------------------------------------

/** How to play Hedgerow, written once, for the card in the game and for the info panel. */
export const HOW_TO_PLAY: HowToPlayText = {
    rules: [
        'Plant one hedge round the field, along the lines from post to post. It\'s a single loop, which never branches, '
        + 'crosses itself or touches itself.',
        'A number in a square says how many of its four sides the hedge runs along. A square without a number could have '
        + 'any. Only one hedge fits every number.',
    ],
    controls: [
        { action: 'Plant hedge', inputs: ['drag'], note: 'Drag from post to post along the lines' },
        { action: 'Clear hedge', inputs: ['drag'], note: 'Drag along it again' },
        { action: 'Cross a side out', inputs: ['click', 'tap'], note: 'Tap between two posts. Tap again to clear it' },
        { action: 'Zoom', inputs: ['pinch', 'wheel', { button: '+' }], note: 'Pinch with two fingers, or turn the wheel' },
        { action: 'Look round', inputs: ['drag'], note: 'Drag from a square\'s middle, or with two fingers' },
        { action: 'Undo', inputs: [{ button: 'Undo' }], note: 'Takes back the last thing you did' },
    ],
    notes: [
        'A cross is your note that the hedge doesn\'t run along a side. A number fades once the hedge round it matches it, '
        + 'and a 0 once its sides are crossed out. A number turns red if the hedge can\'t match it. A post is ringed in red '
        + 'if its sides break a rule, and a loop closed too soon turns red.',
        'Your progress on every field is kept in this browser.',
    ],
};
