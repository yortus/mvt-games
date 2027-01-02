import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, it } from 'vitest';
import { noInexactMath } from './no-inexact-math';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({ languageOptions: { parser: tseslint.parser } });

ruleTester.run('no-inexact-math', noInexactMath, {
    valid: [
        'const d = Math.sqrt(x * x + y * y);',
        'const r = Math.round(Math.abs(x)) + Math.sign(x) * Math.PI;',
        'const d = exactMath.hypot(x, y);',
        'const { min, max } = Math;',
    ],
    invalid: [
        { code: 'const d = Math.hypot(x, y);', errors: [{ messageId: 'exact' }] },
        { code: 'const wave = samples.map(Math.sin);', errors: [{ messageId: 'exact' }] },
        { code: 'const s = Math[\'sin\'](x);', errors: [{ messageId: 'exact' }] },
        { code: 'const { cos, max } = Math;', errors: [{ messageId: 'exact' }] },
        { code: 'const l = Math.log2(x);', errors: [{ messageId: 'inexact' }] },
        { code: 'const p = Math.pow(x, 2);', errors: [{ messageId: 'power' }] },
        { code: 'const p = x ** 2;', errors: [{ messageId: 'power' }] },
        { code: 'x **= 2;', errors: [{ messageId: 'power' }] },
    ],
});
