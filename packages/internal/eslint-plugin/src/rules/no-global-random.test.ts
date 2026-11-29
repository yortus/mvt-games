import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, it } from 'vitest';
import { noGlobalRandom } from './no-global-random';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

ruleTester.run('no-global-random', noGlobalRandom, {
    valid: [
        'const x = random.next();',
        'const angle = Math.PI * random.next();',
        'const random = { random: 1 }; const r = random.random;',
    ],
    invalid: [
        { code: 'const x = Math.random();', errors: [{ messageId: 'random' }] },
        { code: 'function create({ random = Math.random }) {}', errors: [{ messageId: 'random' }] },
        { code: 'shuffle(cards, Math.random);', errors: [{ messageId: 'random' }] },
    ],
});
