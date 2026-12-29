import { expect, it } from 'vitest';
import { createPrimesModel, NUMBER_COUNT, SQUARE_SIDE } from './primes-model';

it('counts the primes', () => {
    const model = createPrimesModel({ countedMs: Infinity });
    expect(model.counted).toBe(NUMBER_COUNT);
    // There are 1229 primes below 10,000, and 23 more by 10,201
    expect(model.primesCounted).toBe(1252);
});

it('winds outward one step at a time, and fills the square', () => {
    const { squareSpots } = createPrimesModel();
    const visited = new Set<string>();
    let longestStep = 0;
    let farthest = 0;
    for (let i = 0; i < NUMBER_COUNT; i++) {
        const x = squareSpots[i * 2];
        const y = squareSpots[i * 2 + 1];
        visited.add(`${x} ${y}`);
        farthest = Math.max(farthest, Math.abs(x), Math.abs(y));
        if (i > 0) longestStep = Math.max(longestStep, Math.abs(x - squareSpots[i * 2 - 2]) + Math.abs(y - squareSpots[i * 2 - 1]));
    }
    expect(visited.size).toBe(NUMBER_COUNT);
    expect(longestStep).toBe(1);
    expect(farthest).toBe((SQUARE_SIDE - 1) / 2);
});

it('lines up forty primes on a diagonal when it starts at 41, as its label says', () => {
    const model = createPrimesModel({ countedMs: Infinity });
    model.firstNumber = 41;
    const flagAt = new Map<string, number>();
    for (let i = 0; i < NUMBER_COUNT; i++) flagAt.set(`${model.squareSpots[i * 2]} ${model.squareSpots[i * 2 + 1]}`, model.primeFlags[i]);
    const reach = (SQUARE_SIDE - 1) / 2;
    const runs = [1, -1].map((slope) => {
        let run = 0;
        let longest = 0;
        for (let x = -reach; x <= reach; x++) {
            run = flagAt.get(`${x} ${x * slope}`) === 1 ? run + 1 : 0;
            longest = Math.max(longest, run);
        }
        return longest;
    });
    expect(Math.max(...runs)).toBe(40);
});

it('picks the number that is touched', () => {
    const model = createPrimesModel({ countedMs: Infinity });
    model.pickAt(1.2, -0.9);
    // One to the right and one up is the third number
    expect(model.picked).toBe(2);
    model.pickAt(500, 0);
    expect(model.picked).toBeUndefined();
});
