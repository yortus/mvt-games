import { expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createOneLineModel, MAX_FOLDS, MAX_POINTS } from './one-line-model';

it('passes through every small square once, always stepping to one beside it', () => {
    const { after, foldPart, pointCount } = createOneLineModel({ random: createRandom({ seed: 1 }), folds: MAX_FOLDS });
    const across = 2 ** MAX_FOLDS;
    const visited = new Set<number>();
    let steps = 0;
    for (let i = 0; i < pointCount; i++) {
        const column = after[i * 2] * across - 0.5;
        const row = after[i * 2 + 1] * across - 0.5;
        visited.add(row * across + column);
        if (i > 0) steps += Math.abs(after[i * 2] - after[i * 2 - 2]) + Math.abs(after[i * 2 + 1] - after[i * 2 - 1]);
    }
    expect(foldPart).toBe(1);
    expect(visited.size).toBe(MAX_POINTS);
    expect(steps).toBeCloseTo((MAX_POINTS - 1) / across, 9);
});

it('begins each fold from the line that the last one left', () => {
    const model = createOneLineModel({ random: createRandom({ seed: 1 }), folds: 3 });
    const unfolded = createOneLineModel({ random: createRandom({ seed: 1 }), folds: 2.5 });
    // Every point of the new line lies on the old one, between two of its points
    let farthest = 0;
    for (let i = 0; i < model.pointCount; i++) {
        let closest = Infinity;
        for (let j = 0; j < unfolded.pointCount - 1; j++) closest = Math.min(closest, measureToLine(model.before, i, unfolded.after, j));
        farthest = Math.max(farthest, closest);
    }
    expect(farthest).toBeLessThan(1e-6);
    // And none of its corners is cut
    const places = new Set(Array.from({ length: model.pointCount }, (_, i) => `${model.before[i * 2]} ${model.before[i * 2 + 1]}`));
    const corners = Array.from({ length: unfolded.pointCount }, (_, i) => `${unfolded.after[i * 2]} ${unfolded.after[i * 2 + 1]}`);
    expect(corners.filter((corner) => !places.has(corner))).toEqual([]);
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns how far point `i` of a list is from the line between points `j` and `j + 1` of another. */
function measureToLine(points: Float32Array, i: number, line: Float32Array, j: number): number {
    const alongX = line[j * 2 + 2] - line[j * 2];
    const alongY = line[j * 2 + 3] - line[j * 2 + 1];
    const x = points[i * 2] - line[j * 2];
    const y = points[i * 2 + 1] - line[j * 2 + 1];
    const part = Math.max(0, Math.min(1, (x * alongX + y * alongY) / (alongX ** 2 + alongY ** 2)));
    return Math.hypot(x - part * alongX, y - part * alongY);
}
