import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What shape a shell bursts into: a ball, a ring, or a willow, whose sparks hang and trail down. */
export type ShellKind = 'ball' | 'ring' | 'willow';

export const SHELL_KINDS: readonly ShellKind[] = ['ball', 'ring', 'willow'];
/** The most fireworks in the sky at once. */
export const FIREWORK_COUNT = 14;
/** How long a rocket climbs before it bursts. */
export const RISE_SECONDS = 1.15;
/** The scene is 1 high, and this wide. The water starts this far down. */
export const SKY_WIDTH = 16 / 9;
export const WATER_LEVEL = 0.78;

/**
 * Fireworks over water. Each one is a rocket that climbs to where it bursts.
 * How its sparks fly from there depends only on how long ago that was.
 */
export interface FireworksModel {
    /** Where each firework bursts, as x and y, and the seconds since then, one after another. While it climbs, the seconds are below 0. */
    readonly bursts: Float32Array;
    /** Each one's hue from 0 to 1, its kind's place in `SHELL_KINDS`, and how far its sparks fly. */
    readonly looks: Float32Array;
    /** How much light all of them give off, and its hue. */
    readonly brightness: number;
    readonly hue: number;
    /** How many go up in a second, by themselves. */
    launchesPerSecond: number;
    /** What the ones that go up by themselves are, or undefined for any of them. */
    kind: ShellKind | undefined;
    readonly seconds: number;
    /** Sends one up to burst at a place. */
    readonly launch: (x: number, y: number) => void;
    /** Sends up one after another for a few seconds, and then all that's left at once. */
    readonly startFinale: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FireworksModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFireworksModel({ random }: FireworksModelOptions): FireworksModel {
    const bursts = new Float32Array(FIREWORK_COUNT * 3);
    const looks = new Float32Array(FIREWORK_COUNT * 3);
    for (let i = 0; i < FIREWORK_COUNT; i++) bursts[i * 3 + 2] = GONE_SECONDS;
    let launchesPerSecond = USUAL_LAUNCHES_PER_SECOND;
    let kind: ShellKind | undefined;
    let seconds = 0;
    let next = 0;
    /** How much of the wait for the next launch is over, as a share of it. */
    let due = 0.9;
    let finaleSeconds = 0;
    let brightness = 0;
    let hue = 0;

    return {
        bursts,
        looks,
        get brightness() {
            return brightness;
        },
        get hue() {
            return hue;
        },
        get launchesPerSecond() {
            return launchesPerSecond;
        },
        set launchesPerSecond(value) {
            launchesPerSecond = value;
        },
        get kind() {
            return kind;
        },
        set kind(value) {
            kind = value;
        },
        get seconds() {
            return seconds;
        },

        launch(x, y) {
            const margin = 0.06;
            launchAt(Math.max(margin, Math.min(SKY_WIDTH - margin, x)), Math.max(margin, Math.min(WATER_LEVEL - 0.2, y)), random.between(0.8, 1.05));
        },

        startFinale() {
            finaleSeconds = FINALE_SECONDS;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            const deltaSeconds = deltaMs / 1000;
            seconds += deltaSeconds;
            for (let i = 0; i < FIREWORK_COUNT; i++) bursts[i * 3 + 2] = Math.min(GONE_SECONDS, bursts[i * 3 + 2] + deltaSeconds);
            finaleSeconds = Math.max(0, finaleSeconds - deltaSeconds);
            due += deltaSeconds * (finaleSeconds > 0 ? FINALE_LAUNCHES_PER_SECOND : launchesPerSecond) * random.between(0.5, 1.5);
            if (due >= 1) {
                due = 0;
                launchAt(random.between(0.2, SKY_WIDTH - 0.2), random.between(0.14, 0.42), random.between(0.65, 1.1));
            }
            measureLight(deltaSeconds);
        },
    };

    function launchAt(x: number, y: number, size: number): void {
        bursts[next * 3] = x;
        bursts[next * 3 + 1] = y;
        bursts[next * 3 + 2] = -RISE_SECONDS;
        const ownHue = random.next();
        const kindIndex = kind === undefined ? random.nextIndex(SHELL_KINDS.length) : SHELL_KINDS.indexOf(kind);
        // A willow's sparks are glowing charcoal, so they're always gold
        looks[next * 3] = SHELL_KINDS[kindIndex] === 'willow' ? GOLD_HUE : ownHue;
        looks[next * 3 + 1] = kindIndex;
        looks[next * 3 + 2] = size;
        next = (next + 1) % FIREWORK_COUNT;
    }

    /**
     * Adds up the light, and moves the hue toward the brightest one's. While
     * several burst in one second, it falls only slowly, so that a busy sky
     * glows, and never flashes often enough to harm anyone.
     */
    function measureLight(deltaSeconds: number): void {
        let sum = 0;
        let most = 0;
        let brightest = 0;
        let recentCount = 0;
        for (let i = 0; i < FIREWORK_COUNT; i++) {
            const age = bursts[i * 3 + 2];
            if (age < 0) continue;
            if (age < 1) recentCount++;
            const light = looks[i * 3 + 2] * Math.exp(-1.7 * age);
            sum += light;
            if (light <= most) continue;
            most = light;
            brightest = i;
        }
        // Light that adds up without end would be blinding in a finale
        const target = (1.7 * sum) / (1 + 0.45 * sum);
        const share = 1 - Math.exp(-deltaSeconds / (target > brightness ? 0.09 : 0.25));
        const change = (target - brightness) * share;
        brightness += recentCount >= BUSY_COUNT ? Math.max(change, -SLOW_FALL_PER_SECOND * deltaSeconds) : change;
        if (most > 0.05) hue = looks[brightest * 3];
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The middle of gold's share of the hues. */
const GOLD_HUE = 0.3;
const USUAL_LAUNCHES_PER_SECOND = 0.55;
const FINALE_SECONDS = 7;
const FINALE_LAUNCHES_PER_SECOND = 3;
/** The sky is busy with this many bursts in a second. */
const BUSY_COUNT = 2;
const SLOW_FALL_PER_SECOND = 0.3;
/** By now, every spark of a firework is out. */
const GONE_SECONDS = 9;
