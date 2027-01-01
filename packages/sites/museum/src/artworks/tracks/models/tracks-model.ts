import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most collisions that show at once, and how many tracks each one has. The first is the particle that came in. */
export const EVENT_COUNT = 6;
export const TRACKS_PER_EVENT = 12;
export const POINTS_PER_TRACK = 220;
/** How long the particles take to fly, slowed down a few thousand million times. */
export const FLIGHT_SECONDS = 1.3;

/**
 * A bubble chamber. Particles come in from the left. One hits another in
 * the liquid, and more fly out. A magnet bends the way of each one, to one
 * side for a positive charge and to the other for a negative one. Each one
 * slows down as it goes, so its way bends ever tighter.
 */
export interface TracksModel {
    /** The points along every track, as x and y, one track after another. The chamber is 1 high. */
    readonly points: Float32Array;
    /** When the particle passed each point: 0 as the first one came in, and 1 at the end of the flight. A point that no particle passed is at 2. */
    readonly times: Float32Array;
    /** Each track's charge: 1, -1, or 0 for a track that isn't there. */
    readonly charges: Float32Array;
    /** How long ago each collision started, in seconds. */
    readonly ages: Float32Array;
    /** Changes whenever the tracks do. */
    readonly version: number;
    /** How strong the magnet is, from -1 to 1. Turned the other way round, it bends every track the other way. */
    magnet: number;
    /** How much energy comes in, from 0 to 1. More of it makes more particles, that fly straighter. */
    energy: number;
    /** How brightly the new bubbles shine, from 0 to 1. */
    readonly brightness: number;
    /** Sends a particle in, to hit another at a place. */
    readonly collide: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TracksModelOptions {
    readonly random: Random;
    /** How wide the chamber is, where 1 is as wide as it's high. */
    readonly chamberWidth: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTracksModel({ random, chamberWidth }: TracksModelOptions): TracksModel {
    const trackCount = EVENT_COUNT * TRACKS_PER_EVENT;
    const points = new Float32Array(trackCount * POINTS_PER_TRACK * 2);
    const times = new Float32Array(trackCount * POINTS_PER_TRACK).fill(NEVER);
    const charges = new Float32Array(trackCount);
    const ages = new Float32Array(EVENT_COUNT).fill(GONE_SECONDS);
    const flights: Flight[] = Array.from({ length: trackCount }, () => ({ x: 0, y: 0, heading: 0, momentum: 1, length: 0, charge: 0, startTime: 0 }));
    let version = 0;
    let magnet = 0.6;
    let energy = 0.5;
    let next = 0;
    let waitSeconds = 0.4;
    let sinceSeconds = Infinity;

    return {
        points,
        times,
        charges,
        ages,
        get version() {
            return version;
        },
        get magnet() {
            return magnet;
        },
        set magnet(value) {
            if (value === magnet) return;
            magnet = value;
            for (let track = 0; track < trackCount; track++) if (charges[track] !== 0) trace(track);
            version++;
        },
        get energy() {
            return energy;
        },
        set energy(value) {
            energy = value;
        },
        get brightness() {
            let sum = 0;
            for (let i = 0; i < EVENT_COUNT; i++) sum += Math.min(1, ages[i] / 0.5) * Math.max(0, 1 - ages[i] / GONE_SECONDS) ** 2;
            return 1 - Math.exp(-0.8 * sum);
        },
        collide,

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            sinceSeconds += deltaSeconds;
            for (let i = 0; i < EVENT_COUNT; i++) ages[i] = Math.min(GONE_SECONDS, ages[i] + deltaSeconds);
            waitSeconds -= deltaSeconds;
            if (waitSeconds <= 0) collide(random.between(0.22, 0.55) * chamberWidth, random.between(0.25, 0.75));
        },
    };

    function collide(x: number, y: number): void {
        if (sinceSeconds < LEAST_GAP_SECONDS) return;
        sinceSeconds = 0;
        waitSeconds = random.between(2.6, 4.2);
        const first = next * TRACKS_PER_EVENT;
        ages[next] = 0;
        next = (next + 1) % EVENT_COUNT;
        for (let i = 0; i < TRACKS_PER_EVENT; i++) charges[first + i] = 0;
        // The one that comes in, which is so fast that it hardly bends
        const slope = random.between(-0.05, 0.05);
        const reach = Math.max(0.05, x) + 0.05;
        const arrivesAt = 0.16;
        fly(first, { x: x - reach, y: y - reach * Math.sin(slope), heading: slope, momentum: 60, length: reach / Math.cos(slope), charge: 1, startTime: 0 }, arrivesAt);
        const count = 3 + Math.round(energy * 4) + random.nextIndex(2);
        for (let i = 1; i <= count; i++) {
            // More of them go on ahead than fly back, the more energy there is
            const heading = slope + random.between(-1, 1) * (1.9 - 1.1 * energy) * (0.3 + 0.7 * random.next());
            fly(first + i, {
                x, y, heading, momentum: (0.35 + 1.3 * random.next()) * (0.6 + 1.6 * energy), length: random.between(0.6, 1.5), charge: i % 2 === 0 ? 1 : -1, startTime: arrivesAt,
            });
        }
        // Something with no charge leaves no bubbles, until it breaks into two that do
        const wayOff = random.between(0.12, 0.3);
        const heading = slope + random.between(-0.7, 0.7);
        for (const side of [-1, 1]) {
            fly(first + count + (side < 0 ? 1 : 2), {
                x: x + Math.cos(heading) * wayOff, y: y + Math.sin(heading) * wayOff, heading: heading + side * random.between(0.08, 0.3),
                momentum: random.between(0.5, 1.5), length: random.between(0.5, 1.1), charge: side, startTime: arrivesAt + 0.8 * wayOff,
            });
        }
        // An electron, knocked out of the liquid by the one that came in. It's so light that it curls up at once
        const knockedAt = random.between(0.35, 0.8);
        fly(first + count + 3, {
            x: x - reach * (1 - knockedAt), y: y - reach * (1 - knockedAt) * Math.sin(slope), heading: slope - random.between(0.3, 1.1), momentum: random.between(0.05, 0.11),
            length: random.between(0.35, 0.6), charge: -1, startTime: arrivesAt * knockedAt,
        });
        version++;
    }

    function fly(track: number, flight: Flight, endTime?: number): void {
        flights[track] = flight;
        charges[track] = flight.charge;
        trace(track, endTime);
    }

    /** Works out the points along a track, a short step at a time. */
    function trace(track: number, endTime?: number): void {
        const { heading: startHeading, momentum: startMomentum, length, charge, startTime } = flights[track];
        let { x, y } = flights[track];
        let heading = startHeading;
        const step = length / (POINTS_PER_TRACK - 1);
        const lasts = endTime === undefined ? Math.min(1 - startTime, length * 0.62) : endTime - startTime;
        for (let i = 0; i < POINTS_PER_TRACK; i++) {
            const at = track * POINTS_PER_TRACK + i;
            const along = i / (POINTS_PER_TRACK - 1);
            points[at * 2] = x;
            points[at * 2 + 1] = y;
            times[at] = startTime + lasts * along;
            // It has lost nearly all its speed by the end
            const momentum = startMomentum * (1 - 0.93 * along);
            // Upward is less, so a positive charge bends the same way as in a book
            heading += (charge * magnet * BEND * step) / momentum;
            x += Math.cos(heading) * step;
            y += Math.sin(heading) * step;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How a particle set off. */
interface Flight {
    readonly x: number;
    readonly y: number;
    readonly heading: number;
    /** How hard it is to turn. */
    readonly momentum: number;
    readonly length: number;
    readonly charge: number;
    /** When it set off, as a share of the flight. */
    readonly startTime: number;
}

const NEVER = 2;
/** How long the bubbles last. */
const GONE_SECONDS = 9;
const LEAST_GAP_SECONDS = 0.35;
/** How far a particle turns for each length of the chamber, with the magnet at its strongest and a momentum of 1. */
const BEND = 3.4;
