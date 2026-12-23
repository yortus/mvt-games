import type { SeaChart } from './sea-chart';

/**
 * Counts the ways to bridge `chart` that meet its numbers, up to `most`, by
 * trying every way, with no rules of the solver's. It gives each link 0, 1
 * or 2 bridges in turn, and backs up as soon as an island has too many, or
 * can no longer get enough, or two bridges cross. A way that meets every
 * number is counted if its bridges join every island. Returns the count,
 * and the first way found. It is slow, so it is for small seas only, to
 * check the solver against.
 */
export function countSolutions(chart: SeaChart, most: number): { count: number; first: Int8Array | undefined } {
    const { islandCount, clues, linkCount, linkIslandA, linkIslandB, islandLinks, crossStarts, crossLinks } = chart;
    const bridges = new Int8Array(linkCount).fill(-1);
    let count = 0;
    let first: Int8Array | undefined;
    search(0);
    return { count, first };

    function search(link: number): void {
        if (count >= most) return;
        if (link === linkCount) {
            if (isJoinedUp()) {
                count++;
                first ??= bridges.slice();
            }
            return;
        }
        for (let value = 0; value <= 2; value++) {
            bridges[link] = value;
            if (isIslandPossible(linkIslandA[link]) && isIslandPossible(linkIslandB[link]) && !isCrossed(link)) search(link + 1);
        }
        bridges[link] = -1;
    }

    function isIslandPossible(island: number): boolean {
        let built = 0;
        let open = 0;
        for (let i = 0; i < 4; i++) {
            const link = islandLinks[island * 4 + i];
            if (link < 0) continue;
            if (bridges[link] < 0) open += 2;
            else built += bridges[link];
        }
        return built <= clues[island] && built + open >= clues[island];
    }

    function isCrossed(link: number): boolean {
        if (bridges[link] === 0) return false;
        for (let i = crossStarts[link]; i < crossStarts[link + 1]; i++) if (bridges[crossLinks[i]] > 0) return true;
        return false;
    }

    function isJoinedUp(): boolean {
        const reached = new Uint8Array(islandCount);
        const queue = [0];
        reached[0] = 1;
        for (let i = 0; i < queue.length; i++) {
            for (let d = 0; d < 4; d++) {
                const link = islandLinks[queue[i] * 4 + d];
                if (link < 0 || bridges[link] === 0) continue;
                const other = linkIslandA[link] === queue[i] ? linkIslandB[link] : linkIslandA[link];
                if (reached[other] === 0) {
                    reached[other] = 1;
                    queue.push(other);
                }
            }
        }
        return queue.length === islandCount;
    }
}
