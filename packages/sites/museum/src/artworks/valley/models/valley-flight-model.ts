import type { SharedModelSource } from '../../artwork';
import type { Random } from '@mvtjs/game-kit/random';
import { createValleyLand, LAND_LENGTH, LAND_WIDTH, type ValleyLand } from './valley-land';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A flight along a valley, which five screens show at once. It follows the
 * river by itself, a little above the ground. Lengths are in the land's units,
 * and angles are in radians.
 */
export interface ValleyFlightModel {
    readonly land: ValleyLand;
    readonly x: number;
    /** The height above the water. */
    readonly y: number;
    readonly z: number;
    /** Which way it flies: 0 along the valley, and more than 0 to the right. */
    readonly heading: number;
    /** How far the nose is up, or down for less than 0. */
    readonly pitch: number;
    /** How far it leans into a turn, with the right wing down for more than 0. */
    readonly bank: number;
    /** The time of day, from 0 at dawn to 1 at dusk. It passes slowly, and turns back at each end. */
    dayTime: number;
    /** Where the sun is, as a direction 1 long: right, up, and along the valley. */
    readonly sun: readonly [x: number, y: number, z: number];
    /** How fast it flies, as a share of its top speed. */
    speed: number;
    /** How much of the sky is cloud, from 0 to 1. */
    cloud: number;
    /** How thick the haze is, from 0 to 1. */
    haze: number;
    /** How long the wind has blown, in seconds, for the clouds and the water. */
    readonly windSeconds: number;
    /** Which way the visitor steers, from -1 for hard left to 1 for hard right, or undefined while it steers itself. */
    steering: number | undefined;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ValleyFlightModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createValleyFlightModel({ random }: ValleyFlightModelOptions): ValleyFlightModel {
    const land = createValleyLand({ random });
    let z = random.between(0, LAND_LENGTH);
    let x = land.riverAt(z);
    let y = findHeightToFly(x, z, 0);
    let heading = findHeadingHome();
    let pitch = 0;
    let bank = 0;
    let turnRate = 0;
    let climbRate = 0;
    let speed = 0.5;
    let cloud = 0.45;
    let haze = 0.4;
    let windSeconds = random.between(0, 500);
    let steering: number | undefined;
    let dayTime = random.between(0.12, 0.3);
    let isTowardDusk = true;
    const sun: [number, number, number] = [0, 0, 0];
    placeSun();

    return {
        land,
        sun,
        get x() {
            return x;
        },
        get y() {
            return y;
        },
        get z() {
            return z;
        },
        get heading() {
            return heading;
        },
        get pitch() {
            return pitch;
        },
        get bank() {
            return bank;
        },
        get dayTime() {
            return dayTime;
        },
        set dayTime(value) {
            dayTime = value;
            placeSun();
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },
        get cloud() {
            return cloud;
        },
        set cloud(value) {
            cloud = value;
        },
        get haze() {
            return haze;
        },
        set haze(value) {
            haze = value;
        },
        get windSeconds() {
            return windSeconds;
        },
        get steering() {
            return steering;
        },
        set steering(value) {
            steering = value;
        },

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            windSeconds += deltaSeconds;
            passTime(deltaSeconds);
            fly(deltaSeconds);
        },
    };

    function passTime(deltaSeconds: number): void {
        dayTime += (isTowardDusk ? deltaSeconds : -deltaSeconds) / DAY_SECONDS;
        if (dayTime >= 1) isTowardDusk = false;
        if (dayTime <= 0) isTowardDusk = true;
        dayTime = Math.max(0, Math.min(1, dayTime));
        placeSun();
    }

    /** It rises on the left, and sets on the right. It's always ahead, so the pictures show it when it's low. */
    function placeSun(): void {
        const angle = LOWEST_SUN + dayTime * (Math.PI - 2 * LOWEST_SUN);
        const size = Math.hypot(Math.cos(angle), 0.8 * Math.sin(angle), SUN_AHEAD);
        sun[0] = -Math.cos(angle) / size;
        sun[1] = (0.8 * Math.sin(angle)) / size;
        sun[2] = SUN_AHEAD / size;
    }

    function fly(deltaSeconds: number): void {
        const distance = deltaSeconds * TOP_SPEED * speed;
        // It turns toward the river's course some way ahead, unless the visitor steers
        const wanted = steering === undefined ? clamp(1.1 * wrapAngle(findHeadingHome() - heading), 1) : steering;
        turnRate += (wanted * MOST_TURN * Math.min(1, 2 * speed) - turnRate) * settle(deltaSeconds, 0.7);
        heading = wrapAngle(heading + turnRate * deltaSeconds);
        bank += (turnRate * 0.85 - bank) * settle(deltaSeconds, 0.5);
        x += Math.sin(heading) * distance;
        z += Math.cos(heading) * distance;

        const wantedClimb = (findHeightToFly(x, z, heading) - y) * 0.8;
        climbRate += (wantedClimb - climbRate) * settle(deltaSeconds, 0.6);
        y = Math.max(land.heightAt(x, z) + LEAST_CLEARANCE, LEAST_CLEARANCE, y + climbRate * deltaSeconds);
        pitch += (clamp(0.028 * climbRate, 0.3) - 0.07 - pitch) * settle(deltaSeconds, 0.6);
    }

    /** Returns the heading from here to the river's course, some way ahead. The land repeats, so there's a river on both sides, and it takes the closer one. */
    function findHeadingHome(): number {
        const across = land.riverAt(z + LOOK_AHEAD) - x;
        return Math.atan2(across - Math.round(across / LAND_WIDTH) * LAND_WIDTH, LOOK_AHEAD);
    }

    /** Returns how high to be, to clear the land here and a little way ahead. */
    function findHeightToFly(fromX: number, fromZ: number, way: number): number {
        let highest = 0;
        for (let ahead = 0; ahead <= 32; ahead += 4) {
            highest = Math.max(highest, land.heightAt(fromX + Math.sin(way) * ahead, fromZ + Math.cos(way) * ahead));
        }
        return highest + CLEARANCE;
    }
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The one flight that all five screens show. */
export const VALLEY_FLIGHT: SharedModelSource<ValleyFlightModel> = { id: 'valley-flight', create: createValleyFlightModel };

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long the sun takes from dawn to dusk. */
const DAY_SECONDS = 150;
/** Where the sun starts, below the horizon, as an angle. */
const LOWEST_SUN = -0.06;
const SUN_AHEAD = 0.95;
/** The top speed, in units a second, and the fastest turn, in radians a second. */
const TOP_SPEED = 18;
const MOST_TURN = 0.5;
/** How far ahead it aims for. */
const LOOK_AHEAD = 34;
/** How far it flies above the land, and the closest that it ever comes. */
const CLEARANCE = 9;
const LEAST_CLEARANCE = 4;

/** Returns how much of the way to a new value to go, for a change that takes about `seconds`. */
function settle(deltaSeconds: number, seconds: number): number {
    return 1 - Math.exp(-deltaSeconds / seconds);
}

function clamp(value: number, most: number): number {
    return Math.max(-most, Math.min(most, value));
}

/** Returns the same angle, from -π to π. */
function wrapAngle(angle: number): number {
    return angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;
}
