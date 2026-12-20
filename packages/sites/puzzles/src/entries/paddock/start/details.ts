import type { EntryDetails } from '@mvtjs/site-kit/entry-types';
import { HOW_TO_PLAY } from './how-to-play';

// ---------------------------------------------------------------------------
// Details
// ---------------------------------------------------------------------------

/** Paddock's long text, for its info panel and the search. The page loads it after its first paint, not with the cards. */
export const details: EntryDetails = {
    description: [
        'A patch of dry grass is dotted with fence posts, one at every corner of every square, and some squares hold a '
        + 'number. Your job is to fence in a paddock: one loop of fence, from post to post, that never branches or crosses '
        + 'itself. Each number says how many of its square\'s four sides the fence runs along. There is only one fence that '
        + 'fits them all, and you can always work it out without a guess. Elsewhere, this kind of logic puzzle is known as '
        + 'Slitherlink, or Loop the Loop.',
        'There is a new paddock every day at each of four levels. The levels differ only in size: Easy is 7 by 7, Medium 10 '
        + 'by 10, Hard 15 by 15, and Expert 25 by 25, which you zoom into and move about. Everyone gets the same paddocks on '
        + 'the same day, and you can still play every day back to the start of 2026. Each paddock you fence is ticked off '
        + 'on the calendar. If you leave one half done, it\'s kept just as you left it.',
    ].join('\n\n'),
    implementation: [
        'Each paddock is made when you first open it. The maker starts from a seed, a number worked out from the date and '
        + 'the level, so every player gets the same puzzle without a request to a server.',
        'First it draws a fence. It grows a patch of squares from one square, adding a square at a time, and the fence is '
        + 'the patch\'s outline. A square joins only if the patch stays in one piece with no holes, and never meets itself '
        + 'at just a corner. Then its outline is a single loop. Squares that would make the patch thicker are less likely to '
        + 'join than squares that make it reach out, so the fence wanders.',
        'Then it writes the right number in every square, and takes numbers away. It visits the squares in a random order, '
        + 'and takes a number away if a solver can still work out the whole fence without it. The solver uses only rules a '
        + 'person can follow: how many sides each number fences, that a post has two sides fenced or none, and that the '
        + 'fence never closes a smaller loop. It also keeps track of each corner of each square, how many of the two sides '
        + 'meeting there can be fenced, which is how you spot that two 3s side by side, or corner to corner, fence their '
        + 'outer sides. Every rule only rules out what can\'t be, so if the solver finishes, there is one fence and no '
        + 'other. A test checks this against a search of every possible fence, on hundreds of small paddocks.',
        'An Expert paddock asks the solver hundreds of times whether a number can go, so the maker checks the squares near '
        + 'each number first, with everything further off taken as known. If even that can\'t be settled, the number stays, '
        + 'and the whole puzzle needn\'t be solved. A paddock you have started is kept with its numbers, so it opens again '
        + 'at once.',
        'The board is drawn once, at the most it can be zoomed, and scaled to show it. So zooming and moving about redraws '
        + 'nothing. Where the camera is, and how far it is zoomed, is presentation state, which the game\'s view keeps. The '
        + 'walkthrough\'s arrow reads the camera too, to point at the right posts.',
    ].join('\n\n'),
    howToPlay: {
        intro: HOW_TO_PLAY.rules.join(' '),
        controls: [
            { action: 'Choose a day', inputs: ['click', 'tap'], note: 'Pick a level from the tabs first' },
            ...HOW_TO_PLAY.controls,
            { action: 'How to play', inputs: [{ button: 'How to play' }], note: 'Shows the rules again, and Show me walks you through fencing' },
        ],
        notes: HOW_TO_PLAY.notes,
    },
};
