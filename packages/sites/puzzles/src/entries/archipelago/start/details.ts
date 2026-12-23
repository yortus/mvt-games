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
        'There is a new sea every day at each of four levels. Easy is 7 by 7, and you can solve it by counting at one '
        + 'island at a time. Medium is 9 by 9, and asks you to keep every island joined: two 1s can\'t join each other, '
        + 'say. Hard, 10 by 11, and Expert, 11 by 13, ask for a step of trying: what if this link had two bridges? Expert '
        + 'has more loops, and no island whose number fills every link it has. Everyone gets the same seas on the same day, and you can still play every day back to the start of 2026. '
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
        + 'the only way left between two parts of the sea must have a bridge. Last, it can try a count for a link, and '
        + 'follow the rules from it: if they break, the link can\'t have that count. Every rule only rules out what '
        + 'can\'t be, so if the solver finishes, there is one solution and no other. A test checks this against a '
        + 'search of every way to bridge hundreds of small seas.',
        'The levels are graded by how far the solver may reason. Easy uses only the first two rules, Medium also keeps '
        + 'everything joined, and Hard and Expert also try. A sea is kept only if the solver finishes it reasoning as '
        + 'far as its level allows, and can\'t reasoning only as far as the level below. Otherwise, the maker lays out '
        + 'another archipelago. Harder levels also have fewer double bridges, so fewer big numbers, and fewer islands '
        + 'whose number fills every link they have, which are the plainest places to start. A sea you have started is '
        + 'kept with its numbers, so it opens again at once.',
        'The board is drawn once, at the most a square is shown, and scaled to fit the window. The walkthrough\'s arrow '
        + 'reads the camera, which says how it is fitted, to point at the right islands.',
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
