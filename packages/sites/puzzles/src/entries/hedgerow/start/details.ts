import type { EntryDetails } from '@mvtjs/site-kit/entry-types';
import { HOW_TO_PLAY } from './how-to-play';

// ---------------------------------------------------------------------------
// Details
// ---------------------------------------------------------------------------

/** Hedgerow's long text, for its info panel and the search. The page loads it after its first paint, not with the cards. */
export const details: EntryDetails = {
    description: [
        'A quiet meadow is marked out with posts, one at every corner of every square, and some squares hold a number. '
        + 'Your job is to plant a hedge round a field: one loop, from post to post, that never branches or crosses itself. '
        + 'Each number says how many of its square\'s four sides the hedge runs along. Only one hedge fits them all, and you '
        + 'can always work it out without a guess. As you go, the squares your marks show are inside the field are shaded '
        + 'a little darker. When it\'s right, the field inside the hedge turns lush green and flowers all '
        + 'over. Elsewhere, this kind of logic puzzle is known as Slitherlink, or Loop the Loop.',
        'There is a new field every day at each of four levels. Easy is 7 by 7, Medium 8 by 8, Hard 10 by 10, and Expert '
        + '10 across by 12 down. On Easy and Medium, there is always a next move you can see by '
        + 'looking at one square or one post. Hard and Expert ask for more, and keep fewer numbers. Everyone gets the same fields on '
        + 'the same day, and you can still play every day back to the start of 2026. Each field you finish is ticked off '
        + 'on the calendar. If you leave one half done, it\'s kept just as you left it.',
    ].join('\n\n'),
    implementation: [
        'Each field is made when you first open it. The maker starts from a seed, a number worked out from the date and '
        + 'the level, so every player gets the same puzzle without a request to a server.',
        'First it lays out a hedge. It grows a patch of squares from one square, adding a square at a time, and the hedge '
        + 'is the patch\'s outline. A square joins only if the patch stays in one piece with no holes, and never meets '
        + 'itself at just a corner. Then its outline is a single loop. Squares that would make the patch thicker are less '
        + 'likely to join than squares that make it reach out, so the hedge wanders.',
        'Then it writes the right number in every square, and takes numbers away. It visits the squares in a random order, '
        + 'and takes a number away if a solver can still work out the whole hedge without it. The solver uses only rules a '
        + 'person can follow: how many sides of hedge each number has, that a post has two sides of hedge or none, and that '
        + 'the hedge never closes a smaller loop. It also keeps track of each corner of each square, how many of the two '
        + 'sides meeting there can be hedge, which is how you spot that two 3s corner to corner have hedge along their '
        + 'outer sides. Every rule only rules out what can\'t be, so if the solver finishes, there is one hedge and no other. '
        + 'A test checks this against a search of every possible hedge, on hundreds of small fields.',
        'The levels are graded by how far the solver may reason. For Easy and Medium, it looks at one square or one post at '
        + 'a time, so about half the squares keep their numbers. For Hard, a square or post may also tell its neighbour '
        + 'what it knows of a corner, one step. For Expert, what is known of corners is passed on as far as it goes, from '
        + 'square to post to square, across the field. That finishes puzzles with about two squares in five numbered, '
        + 'but some steps then take a long chain of thought.',
        'A field asks the solver over a hundred times whether a number can go, so the maker checks the squares near each '
        + 'number first, with everything further off taken as known. If even that can\'t be settled, the number stays, '
        + 'and the whole puzzle needn\'t be solved. A field you have started is kept with its numbers, so it opens again '
        + 'at once.',
        'The board is drawn once, at the most a square is shown, and scaled to fit the window. The walkthrough\'s arrow '
        + 'reads the camera, which says how it is fitted, to point at the right posts.',
    ].join('\n\n'),
    howToPlay: {
        intro: HOW_TO_PLAY.rules.join(' '),
        controls: [
            { action: 'Choose a day', inputs: ['click', 'tap'], note: 'Pick a level from the tabs first' },
            ...HOW_TO_PLAY.controls,
            { action: 'How to play', inputs: [{ button: 'How to play' }], note: 'Shows the rules again, and Show me walks you through planting' },
        ],
        notes: HOW_TO_PLAY.notes,
    },
};
