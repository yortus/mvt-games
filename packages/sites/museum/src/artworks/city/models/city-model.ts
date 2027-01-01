import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** When the night starts and ends, in hours. 24 is midnight. */
export const EVENING = 18;
export const MORNING = 30;

/** A city at night, seen from a slow flight over its roofs. Lengths are in blocks, from one street to the next. */
export interface CityModel {
    /** The time, from `EVENING` to `MORNING`. It passes by itself, and the next evening follows the morning. */
    hour: number;
    /** How many of the windows are lit, from 0 to 1. */
    readonly litShare: number;
    /** How much traffic there is, from 0 to 1. */
    readonly traffic: number;
    /** Where the eye is, over the streets. */
    readonly x: number;
    readonly z: number;
    /** Which way the visitor looks: 0 along the avenues, and more than 0 to the right. */
    readonly heading: number;
    /** How long it has been watched for, in seconds, for the traffic. */
    readonly seconds: number;
    /** How far the dark has spread from the eye in a power cut, in blocks, and how far the light has spread again after it. */
    readonly darkReach: number;
    readonly lightReach: number;
    /** Turns the visitor's head, by an angle. */
    readonly turnBy: (radians: number) => void;
    /** Cuts the power, unless it's out already. It fails one district after another, and comes back the same way. */
    readonly cutPower: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CityModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCityModel({ random }: CityModelOptions): CityModel {
    let hour = random.between(20, 22);
    let litShare = findLitShare(hour);
    let traffic = findTraffic(hour);
    let x = Math.floor(random.between(0, 4000));
    let z = Math.floor(random.between(0, 4000));
    let heading = 0.32;
    let seconds = 0;
    /** How long ago the power went, or undefined while it's on. */
    let cutSeconds: number | undefined;

    return {
        get hour() {
            return hour;
        },
        set hour(value) {
            hour = value;
        },
        get litShare() {
            return litShare;
        },
        get traffic() {
            return traffic;
        },
        get x() {
            return x;
        },
        get z() {
            return z;
        },
        get heading() {
            return heading;
        },
        get seconds() {
            return seconds;
        },
        get darkReach() {
            return cutSeconds === undefined ? 0 : cutSeconds * SPREAD_SPEED;
        },
        get lightReach() {
            return cutSeconds === undefined ? 0 : Math.max(0, cutSeconds - DARK_SECONDS) * SPREAD_SPEED;
        },

        turnBy(radians) {
            heading += radians;
        },

        cutPower() {
            cutSeconds ??= 0;
        },

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            seconds += deltaSeconds;
            hour += deltaSeconds * HOURS_A_SECOND;
            if (hour >= MORNING) hour -= MORNING - EVENING;
            // People take a moment to follow, even if the visitor moves the clock
            const share = 1 - Math.exp(-deltaSeconds / 0.8);
            litShare += (findLitShare(hour) - litShare) * share;
            traffic += (findTraffic(hour) - traffic) * share;
            x += Math.sin(FLIGHT_HEADING) * FLIGHT_SPEED * deltaSeconds;
            z += Math.cos(FLIGHT_HEADING) * FLIGHT_SPEED * deltaSeconds;
            if (cutSeconds === undefined) return;
            cutSeconds += deltaSeconds;
            if ((cutSeconds - DARK_SECONDS) * SPREAD_SPEED > CITY_REACH) cutSeconds = undefined;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const HOURS_A_SECOND = 12 / 240;
/** The way it flies is a little across the streets, so that it doesn't look down the same one all the time. */
const FLIGHT_HEADING = 0.18;
const FLIGHT_SPEED = 0.22;
/** How fast a power cut spreads, in blocks a second, how long each place is dark, and how far off the last lights are. */
const SPREAD_SPEED = 7;
const DARK_SECONDS = 9;
const CITY_REACH = 60;

/** How busy the city is, at a few times of the night, and evenly in between. */
const LIT_SHARES: readonly (readonly [hour: number, share: number])[] = [[18, 0.62], [20, 0.70], [22, 0.52], [24, 0.24], [27, 0.07], [28.5, 0.09], [30, 0.30]];
const TRAFFIC: readonly (readonly [hour: number, share: number])[] = [[18, 1], [20, 0.75], [23, 0.45], [26, 0.12], [28, 0.12], [30, 0.6]];

function findLitShare(hour: number): number {
    return readTable(LIT_SHARES, hour);
}

function findTraffic(hour: number): number {
    return readTable(TRAFFIC, hour);
}

function readTable(table: readonly (readonly [hour: number, share: number])[], hour: number): number {
    let i = 1;
    while (i < table.length - 1 && table[i][0] < hour) i++;
    const from = table[i - 1];
    const to = table[i];
    return from[1] + (to[1] - from[1]) * Math.max(0, Math.min(1, (hour - from[0]) / (to[0] - from[0])));
}
