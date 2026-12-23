import type { SeaChart } from '../models';
import type { DrivingSide } from './driving-side';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The cars that drive about a sea once every island is joined. Each car
 * drives along a road, on the side the cars drive on, to the island at the
 * end. It drives round that island's beach the way a roundabout goes there,
 * clockwise where cars drive on the left, then off along another of its
 * roads, chosen at random. It turns back only where an
 * island has one road. The cars appear one after another, at islands all
 * over the sea, and keep driving until they stop.
 *
 * Positions are in squares, across and down from the sea's top left
 * corner, as the board's are. The cars' randomness comes from a seed of
 * their own, so the same sea always has the same traffic, which keeps a
 * picture of it the same every time.
 */
export interface TrafficViewModel {
    /** How many cars there are, shown or waiting to appear. */
    readonly carCount: number;
    /** Whether each car has appeared. */
    readonly isShown: (car: number) => boolean;
    /** Where each car is, and which way it faces, in radians, 0 facing right and a quarter turn facing down. */
    readonly carX: (car: number) => number;
    readonly carY: (car: number) => number;
    readonly carAngle: (car: number) => number;
    /** Each car's colour, as an index into the colours it is drawn in. */
    readonly carColor: (car: number) => number;

    /** Starts the cars, on the bridges built. They appear one after another, or all at once if `isAtOnce`. */
    start: (isAtOnce: boolean) => void;
    /** Takes every car away. */
    stop: () => void;
    update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TrafficViewModelOptions {
    readonly chart: SeaChart;
    /** How many bridges each link has, read as the cars start. The cars drive on links with one or more. */
    readonly bridgesAt: (link: number) => number;
    /** How many colours the cars come in. */
    readonly colorCount: number;
    /** The side of the road the cars drive on. */
    readonly side: DrivingSide;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the traffic for `chart`, with no cars until it starts. */
export function createTrafficViewModel(options: TrafficViewModelOptions): TrafficViewModel {
    const { chart, bridgesAt, colorCount } = options;
    // Which way is out from the middle of a road to the side the cars drive on, as a quarter turn from the way they
    // face: on the right, clockwise on screen, and on the left, anticlockwise. A roundabout goes round the other way
    const sideways = options.side === 'right' ? 1 : -1;
    const { cols, islandCount, islandPlaces, linkIslandA, linkIslandB, islandLinks } = chart;
    // Each car's state, kept in arrays so driving makes no garbage
    const waitMs = new Float32Array(MOST_CARS);
    const phase = new Uint8Array(MOST_CARS);
    const speed = new Float32Array(MOST_CARS);
    const color = new Uint8Array(MOST_CARS);
    const x = new Float32Array(MOST_CARS);
    const y = new Float32Array(MOST_CARS);
    const angle = new Float32Array(MOST_CARS);
    // On a road: its link, the island it heads to, where it starts and how far it runs, and how far the car has gone
    const link = new Int32Array(MOST_CARS);
    const island = new Int32Array(MOST_CARS);
    const startX = new Float32Array(MOST_CARS);
    const startY = new Float32Array(MOST_CARS);
    const length = new Float32Array(MOST_CARS);
    const gone = new Float32Array(MOST_CARS);
    // Round an island: the angle it came onto the beach at, and the link it will leave by
    const arcStart = new Float32Array(MOST_CARS);
    const exitLink = new Int32Array(MOST_CARS);
    // Each island's roads, as found when the cars start
    const roads = new Int32Array(islandCount * 4);
    const roadCounts = new Uint8Array(islandCount);
    let carCount = 0;
    let seed = SEED;

    return {
        get carCount() { return carCount; },
        isShown: (car) => phase[car] !== WAITING,
        carX: (car) => x[car],
        carY: (car) => y[car],
        carAngle: (car) => angle[car],
        carColor: (car) => color[car],
        start(isAtOnce) {
            seed = SEED;
            let bridged = 0;
            for (let at = 0; at < islandCount; at++) {
                roadCounts[at] = 0;
                for (let i = 0; i < 4; i++) {
                    const road = islandLinks[at * 4 + i];
                    if (road < 0 || bridgesAt(road) === 0) continue;
                    roads[at * 4 + roadCounts[at]++] = road;
                    if (linkIslandA[road] === at) bridged++;
                }
            }
            carCount = bridged === 0 ? 0 : Math.min(MOST_CARS, Math.round(bridged * CARS_PER_BRIDGE));
            for (let car = 0; car < carCount; car++) {
                phase[car] = WAITING;
                waitMs[car] = isAtOnce ? 0 : (APPEARING_MS * car) / carCount;
                speed[car] = LEAST_SPEED + nextRandom() * (MOST_SPEED - LEAST_SPEED);
                color[car] = Math.floor(nextRandom() * colorCount);
                // Islands all over the sea, each with a road
                let at = Math.floor(nextRandom() * islandCount);
                while (roadCounts[at] === 0) at = (at + 1) % islandCount;
                island[car] = at;
                link[car] = -1;
                // Somewhere round the beach
                arcStart[car] = nextRandom() * Math.PI * 2;
            }
            // Those that appear at once are driving at once
            for (let car = 0; car < carCount; car++) if (waitMs[car] === 0) arrive(car, arcStart[car]);
        },
        stop() {
            carCount = 0;
        },
        update(deltaMs) {
            for (let car = 0; car < carCount; car++) {
                if (phase[car] === WAITING) {
                    if (deltaMs === 0) continue;
                    waitMs[car] -= deltaMs;
                    if (waitMs[car] <= 0) arrive(car, arcStart[car]);
                    continue;
                }
                drive(car, (speed[car] * deltaMs) / 1000);
            }
        },
    };

    /** Drives `car` on by `distance` squares, onto the next road or round the next island as it reaches the end of one. */
    function drive(car: number, distance: number): void {
        let left = distance;
        // A long frame can take a car past more than one end
        for (let steps = 0; left > 0 && steps < 8; steps++) {
            const room = length[car] - gone[car];
            if (left < room) {
                gone[car] += left;
                place(car);
                return;
            }
            left -= room;
            gone[car] = length[car];
            place(car);
            if (phase[car] === ON_ROAD) arrive(car, Math.atan2(y[car] - toY(island[car]), x[car] - toX(island[car])));
            else leave(car);
        }
    }

    /** Puts `car` on the beach of its island at `fromAngle`, to drive round it to the start of a road out, chosen at random. */
    function arrive(car: number, fromAngle: number): void {
        const at = island[car];
        const count = roadCounts[at];
        // Not straight back, unless the island has only that road
        let next = roads[at * 4 + Math.floor(nextRandom() * count)];
        if (next === link[car] && count > 1) next = roads[at * 4 + ((indexOfRoad(at, next) + 1) % count)];
        exitLink[car] = next;
        const out = findHeading(at, next);
        // Round the beach the way a roundabout goes, to the side of the road the cars drive on
        const toAngle = out + (sideways * LANE_SHARE) / BEACH_RADIUS;
        let turn = (((sideways * (fromAngle - toAngle)) % TURN) + TURN) % TURN;
        if (turn < SHORTEST_TURN) turn += TURN;
        phase[car] = ON_ISLAND;
        arcStart[car] = fromAngle;
        length[car] = turn * BEACH_RADIUS;
        gone[car] = 0;
        place(car);
    }

    /** Puts `car` at the start of the road it leaves its island by, on the side the cars drive on. */
    function leave(car: number): void {
        const from = island[car];
        const road = exitLink[car];
        const to = linkIslandA[road] === from ? linkIslandB[road] : linkIslandA[road];
        const heading = findHeading(from, road);
        const lane = sideways * (bridgesAt(road) === 2 ? DOUBLE_LANE_SHARE : LANE_SHARE);
        const cos = Math.cos(heading);
        const sin = Math.sin(heading);
        startX[car] = toX(from) + cos * SHORE_SHARE - sin * lane;
        startY[car] = toY(from) + sin * SHORE_SHARE + cos * lane;
        const span = Math.abs(toX(to) - toX(from)) + Math.abs(toY(to) - toY(from));
        phase[car] = ON_ROAD;
        link[car] = road;
        island[car] = to;
        angle[car] = heading;
        length[car] = Math.max(0, span - SHORE_SHARE * 2);
        gone[car] = 0;
        place(car);
    }

    /** Works out where `car` is, and which way it faces, from how far it has gone. */
    function place(car: number): void {
        if (phase[car] === ON_ROAD) {
            x[car] = startX[car] + Math.cos(angle[car]) * gone[car];
            y[car] = startY[car] + Math.sin(angle[car]) * gone[car];
            return;
        }
        const at = arcStart[car] - (sideways * gone[car]) / BEACH_RADIUS;
        x[car] = toX(island[car]) + Math.cos(at) * BEACH_RADIUS;
        y[car] = toY(island[car]) + Math.sin(at) * BEACH_RADIUS;
        angle[car] = at - (sideways * Math.PI) / 2;
    }

    /** The heading from `at` along `road`, in radians. */
    function findHeading(at: number, road: number): number {
        for (let i = 0; i < 4; i++) if (islandLinks[at * 4 + i] === road) return HEADINGS[i];
        return 0;
    }

    function indexOfRoad(at: number, road: number): number {
        for (let i = 0; i < roadCounts[at]; i++) if (roads[at * 4 + i] === road) return i;
        return 0;
    }

    function toX(at: number): number {
        return (islandPlaces[at] % cols) + 0.5;
    }

    function toY(at: number): number {
        return Math.floor(islandPlaces[at] / cols) + 0.5;
    }

    /** A number from 0 up to 1, the next from the cars' own seed. */
    function nextRandom(): number {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** What a car is doing: waiting to appear, driving along a road, or driving round an island. */
const WAITING = 0;
const ON_ROAD = 1;
const ON_ISLAND = 2;

/** The headings of an island's four ways out, up, right, down and left, as `islandLinks` lists them. */
const HEADINGS: readonly number[] = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
const TURN = Math.PI * 2;
/** The least a car turns round an island, so one that would barely turn goes all the way round. */
const SHORTEST_TURN = 0.4;

/** How many cars for each bridge, and the most there are, so a big sea stays quick to draw. */
const CARS_PER_BRIDGE = 2;
const MOST_CARS = 240;
/** How long the cars take to appear, one after another, in ms. */
const APPEARING_MS = 1400;
/** The slowest and fastest cars, in squares a second. */
const LEAST_SPEED = 0.9;
const MOST_SPEED = 1.7;

/**
 * Where the cars drive, as a share of a square: how far a road's lane is
 * from its middle, and a double bridge's road on the side the cars drive
 * on, how far from an island's middle a road starts, and the beach the cars
 * drive round.
 */
const LANE_SHARE = 0.035;
const DOUBLE_LANE_SHARE = 0.11;
const SHORE_SHARE = 0.33;
const BEACH_RADIUS = 0.35;

/** The seed every sea's traffic starts from. */
const SEED = 20261222;
