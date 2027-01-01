import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createTracksModel, POINTS_PER_TRACK, type TracksModel } from './tracks-model';

/** Returns which way a track has turned from its first step to its last: more than 0 for clockwise, as the picture shows it. */
function findTurn({ points }: TracksModel, track: number): number {
    let turn = 0;
    const at = (i: number): [number, number] => [points[(track * POINTS_PER_TRACK + i) * 2], points[(track * POINTS_PER_TRACK + i) * 2 + 1]];
    for (let i = 2; i < POINTS_PER_TRACK; i++) {
        const [[ax, ay], [bx, by], [cx, cy]] = [at(i - 2), at(i - 1), at(i)];
        turn += Math.sign((bx - ax) * (cy - by) - (by - ay) * (cx - bx));
    }
    return Math.sign(turn);
}

describe('the bubble chamber', () => {
    it('bends each charge its own way, and the other way with the magnet turned round', () => {
        const model = createTracksModel({ random: createRandom({ seed: 1 }), chamberWidth: 1.13 });
        model.collide(0.4, 0.5);
        const tracks = Array.from(model.charges.keys()).filter((track) => model.charges[track] !== 0);
        const findTurns = (): number[] => tracks.map((track) => findTurn(model, track));
        const turns = findTurns();
        const [firstCharge, firstTurn] = [model.charges[tracks[0]], turns[0]];
        expect(turns).toEqual(tracks.map((track) => model.charges[track] * firstCharge * firstTurn));
        model.magnet = -model.magnet;
        expect(findTurns()).toEqual(turns.map((turn) => -turn));
    });
});
