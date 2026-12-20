import type { HowToPlayText } from '../../../shared';

// ---------------------------------------------------------------------------
// How to play
// ---------------------------------------------------------------------------

/** How to play Paddock, written once, for the card in the game and for the info panel. */
export const HOW_TO_PLAY: HowToPlayText = {
    rules: [
        'Build one fence round the paddock, along the lines from post to post. It\'s a single loop, which never branches, '
        + 'crosses itself or touches itself.',
        'A number in a square says how many of its four sides the fence runs along. A square without a number could have '
        + 'any. There is only one fence that fits every number.',
    ],
    controls: [
        { action: 'Build fence', inputs: ['drag'], note: 'Drag from post to post along the lines' },
        { action: 'Cross a side out', inputs: ['drag'], note: 'Drag across it, from the middle of a square' },
        { action: 'Change a side', inputs: ['click', 'tap'], note: 'Fence, then a cross, then empty again' },
        { action: 'Rub out', inputs: ['drag'], note: 'Drag over fence, or crosses, again' },
        { action: 'Zoom', inputs: ['pinch', 'wheel', { button: '+' }], note: 'On a big paddock' },
        { action: 'Look round', inputs: ['drag'], note: 'With two fingers, or the right mouse button' },
        { action: 'Undo', inputs: [{ button: 'Undo' }], note: 'Takes back the last thing you did' },
    ],
    notes: [
        'A cross is your note that the fence doesn\'t run along a side. A number fades once the fence round it matches it, '
        + 'and a 0 once its sides are crossed out. A number turns red if the fence can\'t match it. A post is ringed in red if its sides break a rule, and a loop closed too soon turns red.',
        'Your progress on every paddock is kept in this browser.',
    ],
};
