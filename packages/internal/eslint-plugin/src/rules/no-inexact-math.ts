import type { Rule } from 'eslint';

// ---------------------------------------------------------------------------
// Rule
// ---------------------------------------------------------------------------

/**
 * No maths that browsers round differently: `Math.sin`, `Math.hypot`,
 * `Math.pow`, `**` and their like. The JavaScript standard leaves their last
 * digits to each browser, so a game recorded in one wouldn't replay in
 * another. The game kit's `exactMath` gives the same bits everywhere.
 * `Math.sqrt`, and the functions that round, compare or take a sign, are
 * exact, and allowed. Meant for the models of a game that records and
 * replays, and the data they read. A config applies it to them.
 */
export const noInexactMath: Rule.RuleModule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow the `Math` functions, and `**`, that browsers round differently' },
        schema: [],
        messages: {
            exact: 'Browsers round `Math.{{name}}` differently, so a recorded game wouldn\'t replay in another browser. Use `exactMath.{{name}}`, from `@mvtjs/game-kit/exact-math`.',
            inexact: 'Browsers round `Math.{{name}}` differently, so a recorded game wouldn\'t replay in another browser. Work it out with plain arithmetic, `Math.sqrt` or `exactMath`, or add it to `exactMath`, in `@mvtjs/game-kit/exact-math`.',
            power: 'Browsers round powers differently, so a recorded game wouldn\'t replay in another browser. Multiply the number by itself, use `Math.sqrt`, or write `exactMath.exp(p * exactMath.log(x))`.',
        },
    },
    create(context) {
        return {
            MemberExpression: (node) => {
                if (node.object.type !== 'Identifier' || node.object.name !== 'Math') return;
                const name = node.property.type === 'Identifier' && !node.computed
                    ? node.property.name
                    : node.property.type === 'Literal' ? String(node.property.value) : '';
                const problem = findProblem(name);
                if (problem !== undefined) context.report({ node, ...problem });
            },
            // `const { sin } = Math`
            VariableDeclarator: (node) => {
                if (node.init?.type !== 'Identifier' || node.init.name !== 'Math' || node.id.type !== 'ObjectPattern') return;
                for (const property of node.id.properties) {
                    const problem = property.type === 'Property' && property.key.type === 'Identifier' ? findProblem(property.key.name) : undefined;
                    if (problem !== undefined) context.report({ node: property, ...problem });
                }
            },
            BinaryExpression: (node) => {
                if (node.operator === '**') context.report({ node, messageId: 'power' });
            },
            AssignmentExpression: (node) => {
                if (node.operator === '**=') context.report({ node, messageId: 'power' });
            },
        };
    },
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** What `exactMath` has. */
const EXACT_STAND_INS = new Set(['sin', 'cos', 'atan2', 'hypot', 'exp', 'log']);

/** What else the standard leaves to each browser. */
const INEXACT = new Set(['tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'expm1', 'log1p', 'log2', 'log10', 'cbrt']);

/** What's wrong with `Math`'s member `name`, as its message, or undefined if it's exact. */
function findProblem(name: string): { readonly messageId: string; readonly data?: { readonly name: string } } | undefined {
    if (name === 'pow') return { messageId: 'power' };
    if (EXACT_STAND_INS.has(name)) return { messageId: 'exact', data: { name } };
    return INEXACT.has(name) ? { messageId: 'inexact', data: { name } } : undefined;
}
