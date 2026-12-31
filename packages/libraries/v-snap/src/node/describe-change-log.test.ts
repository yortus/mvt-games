import { describe, expect, it } from 'vitest';
import type { VisualTick } from '../protocol.ts';
import { describeChangeLog, MAX_LOG_ROWS, SHORT_LOG_ROWS } from './describe-change-log.ts';

const STILL = { share: 0, amount: 0, changedBack: { count: 0 } };

/** Returns the ticks of a filmstrip, from what each one changed. */
function toTicks(changes: readonly Omit<VisualTick, 'ms'>[]): VisualTick[] {
    return changes.map((change, i) => ({ ...change, ms: (i + 1) * 16 }));
}

describe('describeChangeLog', () => {
    it('has a row for each tick that changed something, and one for each run of those that did not', () => {
        const glitch = { share: 0.0014, amount: 272.4, changedBack: { count: 272, rect: { x: 400, y: 200, width: 16, height: 16 } } };
        expect(describeChangeLog(toTicks([STILL, STILL, STILL, glitch, { share: 0.00001, amount: 0.25 }]))).toEqual([
            'tick       changed   amount   changed back',
            '16-48 ms   0%        0',
            '64 ms      0.14%     272      272 in 400,200,16,16',
            '80 ms      <0.01%    0.3',
        ]);
    });

    it('prints only the ticks that changed back the most, in order, if there are too many', () => {
        const ticks = toTicks(Array.from({ length: MAX_LOG_ROWS + 1 }, (_, i) => ({ share: 0.01, amount: 1, changedBack: { count: i % 50 } })));
        const lines = describeChangeLog(ticks);
        // With the headings, and the line that says so.
        expect(lines).toHaveLength(SHORT_LOG_ROWS + 2);
        const times = lines.slice(1, -1).map((line) => parseInt(line, 10));
        expect(times).toEqual([...times].sort((a, b) => a - b));
        expect(times).toContain(50 * 16);
        expect(times).not.toContain(16);
    });

    it('says when most ticks changed too much of the image to find a glitch', () => {
        const busy = { share: 0.23, amount: 9, changedBack: { count: 0 } };
        const hasWarning = (ticks: readonly VisualTick[]): boolean => describeChangeLog(ticks).some((line) => line.includes('hide a glitch'));
        expect(hasWarning(toTicks([busy, busy, STILL]))).toBe(true);
        expect(hasWarning(toTicks([busy, STILL, STILL]))).toBe(false);
    });
});
