import { describe, expect, it } from 'vitest';
import { createArchipelagoPuzzle, LEVEL_SETTINGS } from '../models';
import { createTrafficViewModel } from './traffic-view-model';

const { chart, solution } = createArchipelagoPuzzle({ seed: 1, settings: LEVEL_SETTINGS.medium });

describe('TrafficViewModel', () => {
    it.each(['left', 'right'] as const)('keeps every car on a road or a beach, driving on the %s, as they appear one after another', (side) => {
        const traffic = createTrafficViewModel({ chart, bridgesAt: (link) => solution[link], colorCount: 8, side });
        traffic.start(false);
        expect(traffic.carCount).toBeGreaterThan(0);
        expect(traffic.isShown(traffic.carCount - 1)).toBe(false);
        const offRoad: string[] = [];
        let stuck = 0;
        // 20 seconds, a frame at a time
        for (let frame = 0; frame < 1200; frame++) {
            const lastX = Array.from({ length: traffic.carCount }, (_, car) => traffic.carX(car));
            traffic.update(1000 / 60);
            for (let car = 0; car < traffic.carCount; car++) {
                if (!traffic.isShown(car)) continue;
                if (!isOnRoadOrBeach(traffic.carX(car), traffic.carY(car))) offRoad.push(`car ${car} at frame ${frame}`);
                if (frame === 1199 && traffic.carX(car) === lastX[car]) stuck++;
            }
        }
        expect(offRoad.slice(0, 3)).toEqual([]);
        // A car driving straight down stays at the same x, but not most of them
        expect(stuck).toBeLessThan(traffic.carCount / 2);
        traffic.stop();
        expect(traffic.carCount).toBe(0);
    });
});

/** Whether (`x`, `y`) is near the line of a link with bridges, between its islands, or near an island's beach. */
function isOnRoadOrBeach(x: number, y: number): boolean {
    const { cols, islandCount, islandPlaces, linkCount, linkIslandA, linkIslandB, linkIsAcross } = chart;
    const toX = (island: number): number => (islandPlaces[island] % cols) + 0.5;
    const toY = (island: number): number => Math.floor(islandPlaces[island] / cols) + 0.5;
    for (let island = 0; island < islandCount; island++) {
        if (Math.abs(Math.hypot(x - toX(island), y - toY(island)) - 0.35) < 0.02) return true;
    }
    for (let link = 0; link < linkCount; link++) {
        if (solution[link] === 0) continue;
        const a = linkIslandA[link];
        const b = linkIslandB[link];
        const isAcross = linkIsAcross[link] === 1;
        const along = isAcross ? x : y;
        const off = isAcross ? Math.abs(y - toY(a)) : Math.abs(x - toX(a));
        if (along >= (isAcross ? toX(a) : toY(a)) && along <= (isAcross ? toX(b) : toY(b)) && off <= 0.12) return true;
    }
    return false;
}
