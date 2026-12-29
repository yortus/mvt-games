import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * An island, divided into countries. Each place on it belongs to the site
 * nearest to it, and each site to a country, or to the sea. The places are
 * pushed about by some gentle waves first, so that borders wander.
 */
export interface Island {
    /** Each site's x and y, from 0 to 1, and its country, or -1 for the sea, one after another. */
    readonly sites: Float32Array;
    readonly countryCount: number;
    /** The countries that share a border with each country. */
    readonly neighbours: readonly (readonly number[])[];
    /** Returns the country at a place, or -1 for the sea. */
    readonly findCountryAt: (x: number, y: number) => number;
}

/** The sites are roughly on a grid, with this many each way. */
export const SITES_ACROSS = 11;

/** The waves that push places about: how far, how many times across, how many times down, and from where they start, for x and then y. */
export const WAVES: readonly (readonly [number, number, number, number])[] = [
    [0.020, 4, 13, 1.3], [0.009, 17, 27, 0.4], [0.004, 53, 41, 2.0],
    [0.020, 12, 5, 4.1], [0.009, 29, -15, 2.7], [0.004, 38, 57, 5.2],
];

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createIsland(random: Random): Island {
    const siteCount = SITES_ACROSS * SITES_ACROSS;
    const sites = new Float32Array(3 * siteCount);
    const shape = [random.between(0, 6), random.between(0, 6)];
    let countryCount = 0;
    for (let i = 0; i < siteCount; i++) {
        const x = ((i % SITES_ACROSS) + 0.5 + random.between(-0.42, 0.42)) / SITES_ACROSS;
        const y = (Math.floor(i / SITES_ACROSS) + 0.5 + random.between(-0.42, 0.42)) / SITES_ACROSS;
        // The coast is a circle with some bays in it
        const angle = Math.atan2(y - 0.5, x - 0.5);
        const coast = 0.385 + 0.035 * Math.sin(3 * angle + shape[0]) + 0.025 * Math.sin(5 * angle + shape[1]);
        const isLand = Math.hypot(x - 0.5, y - 0.5) < coast;
        sites[3 * i] = x;
        sites[3 * i + 1] = y;
        sites[3 * i + 2] = isLand ? countryCount : -1;
        if (isLand) countryCount++;
    }
    // Some countries take over a neighbour, which makes shapes that bend round one another
    const siteAt = new Int16Array(SAMPLES * SAMPLES);
    for (let i = 0; i < siteAt.length; i++) siteAt[i] = findSite(((i % SAMPLES) + 0.5) / SAMPLES, (Math.floor(i / SAMPLES) + 0.5) / SAMPLES);
    const names = Array.from({ length: countryCount }, (_, i) => i);
    const taken = new Set<number>();
    for (const [a, b] of listBorders((sample) => sites[3 * siteAt[sample] + 2])) {
        if (taken.has(a) || taken.has(b) || random.next() > TAKEOVER_CHANCE) continue;
        taken.add(a);
        taken.add(b);
        names[b] = a;
    }
    // Numbers the ones that are left from 0 again
    const numbers = new Map([...new Set(names)].map((name, i) => [name, i]));
    for (let i = 0; i < siteCount; i++) if (sites[3 * i + 2] >= 0) sites[3 * i + 2] = numbers.get(names[sites[3 * i + 2]]) ?? -1;
    const neighbours: number[][] = Array.from({ length: numbers.size }, () => []);
    for (const [a, b] of listBorders((sample) => sites[3 * siteAt[sample] + 2])) {
        neighbours[a].push(b);
        neighbours[b].push(a);
    }
    return { sites, countryCount: numbers.size, neighbours, findCountryAt: (x, y) => sites[3 * findSite(x, y) + 2] };

    function findSite(x: number, y: number): number {
        let atX = x;
        let atY = y;
        for (let i = 0; i < WAVES.length; i++) {
            const [push, across, down, start] = WAVES[i];
            const wave = push * Math.sin(across * x + down * y + start);
            if (i < WAVES.length / 2) atX += wave;
            else atY += wave;
        }
        let nearest = 0;
        let least = Infinity;
        for (let i = 0; i < siteCount; i++) {
            const distance = (sites[3 * i] - atX) ** 2 + (sites[3 * i + 1] - atY) ** 2;
            if (distance >= least) continue;
            least = distance;
            nearest = i;
        }
        return nearest;
    }

    /** Lists each pair of countries that meet somewhere, once. `countryOf` returns a sample's country. */
    function listBorders(countryOf: (sample: number) => number): [number, number][] {
        const found = new Map<number, [number, number]>();
        for (let i = 0; i < siteAt.length; i++) {
            const here = countryOf(i);
            for (const other of [(i + 1) % SAMPLES === 0 ? i : i + 1, i + SAMPLES < siteAt.length ? i + SAMPLES : i]) {
                const there = countryOf(other);
                if (here === there || here < 0 || there < 0) continue;
                const pair: [number, number] = [Math.min(here, there), Math.max(here, there)];
                found.set(pair[0] * 1000 + pair[1], pair);
            }
        }
        return [...found.values()];
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many places to look at each way, to find out which countries meet. */
const SAMPLES = 170;
const TAKEOVER_CHANCE = 0.16;
