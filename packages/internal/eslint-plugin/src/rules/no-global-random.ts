import type { Rule } from 'eslint';

// ---------------------------------------------------------------------------
// Rule
// ---------------------------------------------------------------------------

/**
 * No global random source: a model receives its random numbers as an option, a
 * seeded source or a seed to create one, so that a game replays exactly
 * from recorded input and a test can fix the dice. Reports every use of
 * `Math.random`, called or passed on, such as a default of
 * `random = Math.random`. Meant for model files; a config applies it to
 * them. An entry's start, where a fresh game is meant to differ, may still
 * pick a seed with `Math.random()`.
 */
export const noGlobalRandom: Rule.RuleModule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow `Math.random`; pass a seeded random source in as an option' },
        schema: [],
        messages: {
            random: "`Math.random` can't be seeded, so a game can't replay exactly. Pass a seeded source in as an option instead.",
        },
    },
    create(context) {
        return {
            MemberExpression: (node) => {
                if (node.computed || node.object.type !== 'Identifier' || node.object.name !== 'Math') return;
                if (node.property.type === 'Identifier' && node.property.name === 'random') {
                    context.report({ node, messageId: 'random' });
                }
            },
        };
    },
};
