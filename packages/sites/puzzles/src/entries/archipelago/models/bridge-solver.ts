import type { SeaChart } from './sea-chart';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the solver worked out: how many bridges each link has, if it knows. */
export interface BridgeSolution {
    /** Whether every link's bridges are known. Then the puzzle has this one solution, and no other. */
    readonly isFinished: boolean;
    /** Whether the numbers can't all be met, by any bridges. */
    readonly isBroken: boolean;
    /** Each link's bridges, 0, 1 or 2, where it is known, or -1 where it isn't. */
    readonly bridges: Int8Array;
}

/**
 * Works out a sea's bridges from its numbers, by rules a person can follow,
 * with no guessing. It keeps, for each link, which of 0, 1 and 2 bridges it
 * could still have, and rules out what can't be, until nothing more can be
 * ruled out:
 *
 * - **Numbers**: an island's links must add up to its number. A link keeps
 *   only the counts that some way of making the number uses.
 * - **Crossings**: a link that must have a bridge leaves none for the links
 *   it crosses.
 * - **Cut off**: a count that would fill every island in a group, joined by
 *   bridges, while islands outside it are left, would cut the group off.
 *   So two 1s can't join each other, nor two 2s with a double bridge.
 * - **The only way across**: if a link is the only way left between two
 *   parts of the sea, it must have a bridge.
 *
 * Every rule only rules out what can't be. So if the solver finishes, the
 * bridges it found are the only ones that meet the numbers.
 */
export interface BridgeSolver {
    solve: () => BridgeSolution;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BridgeSolverOptions {
    readonly chart: SeaChart;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a solver for `chart`. */
export function createBridgeSolver(options: BridgeSolverOptions): BridgeSolver {
    const { chart } = options;
    const { islandCount, clues, linkCount, linkIslandA, linkIslandB, islandLinks, crossStarts, crossLinks } = chart;
    // Which counts each link could still have, as bits: 1 for none, 2 for one and 4 for two
    const counts = new Uint8Array(linkCount);
    // The groups of islands joined by links that must have a bridge, and how many more bridges each group can take
    const group = new Int32Array(islandCount);
    const groupSize = new Int32Array(islandCount);
    const groupRoom = new Int32Array(islandCount);
    // How many more bridges each island can take, and the groups an island's links would join, while a way of making its number is checked
    const islandRoom = new Int32Array(islandCount);
    const joinedGroups = new Int32Array(4);
    // Each link's least count when the groups were found. What was true then is true still, so the groups' rules read these
    const leastWhenGrouped = new Uint8Array(linkCount);
    // For finding the only ways across: when each island was first reached, and the earliest island reachable from it
    const reachedAt = new Int32Array(islandCount);
    const lowest = new Int32Array(islandCount);
    let reachCount = 0;
    let isBroken = false;

    return {
        solve() {
            counts.fill(ANY);
            isBroken = false;
            let isChanged = true;
            while (isChanged && !isBroken) {
                isChanged = applyNumbers();
                if (isBroken) break;
                isChanged = applyCrossings() || isChanged;
                if (isChanged || isBroken) continue;
                isChanged = applyCutOff();
                if (isChanged || isBroken) continue;
                isChanged = applyOnlyWays();
            }
            const bridges = new Int8Array(linkCount);
            let isFinished = !isBroken;
            for (let link = 0; link < linkCount; link++) {
                bridges[link] = ONLY_COUNT[counts[link]];
                if (bridges[link] < 0) isFinished = false;
            }
            return { isFinished, isBroken, bridges };
        },
    };

    /**
     * Keeps, for each link, only the counts that some way of making each of
     * its islands' numbers uses. A way that would cut off the island and the
     * islands it joins, filling them all while others are left, doesn't
     * count.
     */
    function applyNumbers(): boolean {
        findGroups();
        let isChanged = false;
        const sets = [0, 0, 0, 0];
        const kept = [0, 0, 0, 0];
        const ways = [0, 0, 0, 0];
        for (let island = 0; island < islandCount && !isBroken; island++) {
            const base = island * 4;
            for (let i = 0; i < 4; i++) {
                sets[i] = islandLinks[base + i] < 0 ? NONE_ONLY : counts[islandLinks[base + i]];
                kept[i] = 0;
            }
            for (let a = 0; a < 3; a++) {
                if ((sets[0] & (1 << a)) === 0) continue;
                for (let b = 0; b < 3; b++) {
                    if ((sets[1] & (1 << b)) === 0) continue;
                    for (let c = 0; c < 3; c++) {
                        if ((sets[2] & (1 << c)) === 0) continue;
                        const d = clues[island] - a - b - c;
                        if (d < 0 || d > 2 || (sets[3] & (1 << d)) === 0) continue;
                        ways[0] = a;
                        ways[1] = b;
                        ways[2] = c;
                        ways[3] = d;
                        if (isCutOff(island, ways)) continue;
                        kept[0] |= 1 << a;
                        kept[1] |= 1 << b;
                        kept[2] |= 1 << c;
                        kept[3] |= 1 << d;
                    }
                }
            }
            for (let i = 0; i < 4; i++) {
                const link = islandLinks[base + i];
                if (link >= 0) isChanged = narrow(link, kept[i]) || isChanged;
                else if (kept[i] === 0) isBroken = true;
            }
        }
        return isChanged;
    }

    /**
     * Whether giving `island`'s links the counts in `ways` would fill it and
     * every island it would then be joined to, while islands are left
     * outside them, or would give a neighbour more bridges than it has room
     * for. Either can't be right.
     */
    function isCutOff(island: number, ways: readonly number[]): boolean {
        const own = findGroup(island);
        let size = groupSize[own];
        let room = groupRoom[own];
        let joined = 0;
        for (let i = 0; i < 4; i++) {
            const link = islandLinks[island * 4 + i];
            if (link < 0) continue;
            const extra = ways[i] - leastWhenGrouped[link];
            const other = linkIslandA[link] === island ? linkIslandB[link] : linkIslandA[link];
            if (extra > islandRoom[other]) return true;
            room -= extra * 2;
            if (ways[i] === 0) continue;
            // Each group joined counts once
            const root = findGroup(other);
            if (root === own || isJoinedAlready(root, joined)) continue;
            joinedGroups[joined++] = root;
            size += groupSize[root];
            room += groupRoom[root];
        }
        return room === 0 && size < islandCount;
    }

    function isJoinedAlready(root: number, joined: number): boolean {
        for (let i = 0; i < joined; i++) if (joinedGroups[i] === root) return true;
        return false;
    }

    /** Leaves no bridges on the links that cross a link that must have one. */
    function applyCrossings(): boolean {
        let isChanged = false;
        for (let link = 0; link < linkCount; link++) {
            if ((counts[link] & NONE_ONLY) !== 0) continue;
            for (let i = crossStarts[link]; i < crossStarts[link + 1]; i++) isChanged = narrow(crossLinks[i], NONE_ONLY) || isChanged;
        }
        return isChanged;
    }

    /**
     * Rules out any count that would fill every island of a group, while
     * islands outside it are left, so cutting the group off from them.
     */
    function applyCutOff(): boolean {
        findGroups();
        let isChanged = false;
        for (let link = 0; link < linkCount && !isBroken; link++) {
            const least = leastWhenGrouped[link];
            const a = findGroup(linkIslandA[link]);
            const b = findGroup(linkIslandB[link]);
            for (let count = least + 1; count <= 2; count++) {
                if ((counts[link] & (1 << count)) === 0) continue;
                // Each island at the link's ends takes the extra bridges
                const added = (count - least) * 2;
                const room = (a === b ? groupRoom[a] : groupRoom[a] + groupRoom[b]) - added;
                const size = a === b ? groupSize[a] : groupSize[a] + groupSize[b];
                if (room === 0 && size < islandCount) isChanged = narrow(link, counts[link] & ~(1 << count)) || isChanged;
            }
        }
        return isChanged;
    }

    /** Finds the groups of islands joined by links that must have a bridge, and breaks the puzzle if one is cut off already. */
    function findGroups(): void {
        for (let island = 0; island < islandCount; island++) {
            group[island] = island;
            groupSize[island] = 0;
            groupRoom[island] = 0;
        }
        for (let link = 0; link < linkCount; link++) {
            leastWhenGrouped[link] = LEAST_COUNT[counts[link]];
            if (leastWhenGrouped[link] === 0) continue;
            const a = findGroup(linkIslandA[link]);
            const b = findGroup(linkIslandB[link]);
            if (a !== b) group[a] = b;
        }
        for (let island = 0; island < islandCount; island++) {
            let room = clues[island];
            for (let i = 0; i < 4; i++) {
                const link = islandLinks[island * 4 + i];
                if (link >= 0) room -= leastWhenGrouped[link];
            }
            islandRoom[island] = room;
            const root = findGroup(island);
            groupSize[root]++;
            groupRoom[root] += room;
        }
        for (let island = 0; island < islandCount; island++) {
            if (group[island] === island && groupRoom[island] === 0 && groupSize[island] < islandCount) isBroken = true;
        }
    }

    function findGroup(island: number): number {
        let root = island;
        while (group[root] !== root) root = group[root];
        while (group[island] !== root) {
            const next = group[island];
            group[island] = root;
            island = next;
        }
        return root;
    }

    /**
     * Finds each link that is the only way left between two parts of the
     * sea, with the links that could have a bridge, and rules out its having
     * none. Breaks the puzzle if the sea is in parts already.
     */
    function applyOnlyWays(): boolean {
        reachedAt.fill(-1);
        reachCount = 0;
        const isCut = new Uint8Array(linkCount);
        reach(0, -1, isCut);
        if (reachCount < islandCount) {
            isBroken = true;
            return false;
        }
        let isChanged = false;
        for (let link = 0; link < linkCount; link++) if (isCut[link] === 1) isChanged = narrow(link, counts[link] & ~NONE_ONLY) || isChanged;
        return isChanged;
    }

    /** Reaches every island it can from `island`, over links that could have a bridge, and marks each link that is the only way across. */
    function reach(island: number, cameBy: number, isCut: Uint8Array): void {
        reachedAt[island] = reachCount;
        lowest[island] = reachCount;
        reachCount++;
        for (let i = 0; i < 4; i++) {
            const link = islandLinks[island * 4 + i];
            if (link < 0 || link === cameBy || counts[link] === NONE_ONLY) continue;
            const other = linkIslandA[link] === island ? linkIslandB[link] : linkIslandA[link];
            if (reachedAt[other] < 0) {
                reach(other, link, isCut);
                lowest[island] = Math.min(lowest[island], lowest[other]);
                if (lowest[other] > reachedAt[island]) isCut[link] = 1;
            }
            else lowest[island] = Math.min(lowest[island], reachedAt[other]);
        }
    }

    /** Keeps only `kept` of `link`'s counts, and breaks the puzzle if none are left. Returns whether any went. */
    function narrow(link: number, kept: number): boolean {
        const next = counts[link] & kept;
        if (next === counts[link]) return false;
        counts[link] = next;
        if (next === 0) isBroken = true;
        return true;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Every count, and none only, as bits. */
const ANY = 0b111;
const NONE_ONLY = 0b001;

/** For each set of counts, its least count, and its one count, or -1 if it has several. */
const LEAST_COUNT: readonly number[] = [0, 0, 1, 0, 2, 0, 1, 0];
const ONLY_COUNT: readonly number[] = [-1, 0, 1, -1, 2, -1, -1, -1];
