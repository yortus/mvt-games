import type { EntryDetails } from '@mvtjs/site-kit/entry-types';
import { HOW_TO_PLAY } from './how-to-play';

// ---------------------------------------------------------------------------
// Details
// ---------------------------------------------------------------------------

/** Archipelago's long text, for its info panel and the search. The page loads it after its first paint, not with the cards. */
export const details: EntryDetails = {
    description: [
        'A bright tropical sea is dotted with islands, each with deep green jungle in its middle, a sandy beach round it, and a number. Your job is to join '
        + 'them all up with bridges, little roads over the sea. A bridge runs straight across or down, from one island to another, and never crosses '
        + 'another bridge. Two islands can have one bridge between them, or two side by side, and each number says how '
        + 'many bridges reach its island. Only one way of bridging fits them all, and you can always work it out without '
        + 'a guess. When it\'s right, lots of tiny, brightly coloured cars come out and drive about your roads. Elsewhere, this kind of logic puzzle '
        + 'is known as Bridges, or Hashiwokakero.',
        'There is a new sea every day at each of four levels. The levels differ only in size: Easy is 7 by 7, Medium 10 '
        + 'by 10, Hard 15 by 15, and Expert 25 by 25, with about 150 islands, which you zoom into and wander about. '
        + 'Everyone gets the same seas on the same day, and you can still play every day back to the start of 2026. '
        + 'Each sea you finish is ticked off on the calendar. If you leave one half done, it\'s kept just as you left it.',
    ].join('\n\n'),
    implementation: [
        'Each sea is made when you first open it. The maker starts from a seed, a number worked out from the date and '
        + 'the level, so every player gets the same puzzle without a request to a server.',
        'First it lays out an archipelago. It starts from one island, and adds an island at a time, at the end of a new '
        + 'bridge from an island it has already. A new island never lands next to another, or where a bridge passes, '
        + 'and a new bridge never crosses one, so the bridges always join every island. Last, it adds a few bridges '
        + 'between islands that can see each other already, so the bridges make loops as well as branches. Then it '
        + 'writes on each island how many bridges reach it, and hides the bridges.',
        'Then a solver works the bridges out again from the numbers, with rules a person can follow. It keeps track of '
        + 'whether each link between two islands could have no bridges, one or two. An island\'s links must add up to '
        + 'its number. A link with a bridge leaves no room for the links it crosses. A group of islands that would be '
        + 'full, with islands left outside it, would be cut off, so two 1s can\'t join each other. And a link that is '
        + 'the only way left between two parts of the sea must have a bridge. Every rule only rules out what can\'t be, '
        + 'so if the solver finishes, there is one solution and no other. If it can\'t finish, the maker lays out '
        + 'another archipelago. A test checks this against a search of every way to bridge hundreds of small seas.',
        'A big sea often has a stretch where bridges could shift round a loop, so the maker tries a few dozen times '
        + 'for an Expert sea, which takes a moment. A sea you have started is kept with its numbers, so it opens again '
        + 'at once.',
        'The board is drawn once, at the most it can be zoomed, and scaled to show it. So zooming and moving about redraws '
        + 'nothing. Where the camera is, and how far it is zoomed, is presentation state, which the game\'s view keeps. The '
        + 'walkthrough\'s arrow reads the camera too, to point at the right islands.',
    ].join('\n\n'),
    howToPlay: {
        intro: HOW_TO_PLAY.rules.join(' '),
        controls: [
            { action: 'Choose a day', inputs: ['click', 'tap'], note: 'Pick a level from the tabs first' },
            ...HOW_TO_PLAY.controls,
            { action: 'How to play', inputs: [{ button: 'How to play' }], note: 'Shows the rules again, and Show me walks you through bridging' },
        ],
        notes: HOW_TO_PLAY.notes,
    },
};
