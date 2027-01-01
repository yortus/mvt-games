import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const BIRD_COUNT = 2400;

/**
 * Birds in a sky that's 1 high. Each one steers by the birds round it: it
 * keeps up with them, and moves away where they crowd. The flock's roost
 * wanders, and draws back a bird that strays. A hawk scatters them.
 */
export interface FlockModel {
    /** Each bird's place, and how far it flies in a second, as x and y, one bird after another. */
    readonly places: Float32Array;
    readonly speeds: Float32Array;
    readonly seconds: number;
    /** How closely the birds fly together, from 0 to 1. */
    closeness: number;
    /** How much each bird follows whims of its own, from 0 to 1. */
    restlessness: number;
    /** Whether a hawk is about, and where. */
    readonly isHawkHere: boolean;
    readonly hawkX: number;
    readonly hawkY: number;
    readonly hawkHeading: number;
    /** Sends a hawk to a place. It leaves after a few seconds. */
    readonly sendHawk: (x: number, y: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FlockModelOptions {
    readonly random: Random;
    /** How wide the sky is, where 1 is as wide as it's high. */
    readonly skyWidth: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFlockModel({ random, skyWidth }: FlockModelOptions): FlockModel {
    const places = new Float32Array(BIRD_COUNT * 2);
    const speeds = new Float32Array(BIRD_COUNT * 2);
    // The sky in squares, with a margin all round: how many birds are in each one, and which way they fly
    const columns = Math.ceil((skyWidth + 2 * MARGIN) / SQUARE) + 1;
    const rows = Math.ceil((1 + 2 * MARGIN) / SQUARE) + 1;
    const counts = new Float32Array(columns * rows);
    const flowsX = new Float32Array(columns * rows);
    const flowsY = new Float32Array(columns * rows);
    const scratch = new Float32Array(columns * rows);
    const phase = random.between(0, 100);
    let closeness = 0.5;
    let restlessness = 0.35;
    let seconds = 0;
    let hawkMs = 0;
    let hawkX = 0;
    let hawkY = 0;
    let hawkHeading = 0;
    let targetX = 0;
    let targetY = 0;
    for (let i = 0; i < BIRD_COUNT; i++) {
        const angle = random.between(0, 2 * Math.PI);
        const away = 0.24 * Math.sqrt(random.next());
        places[i * 2] = skyWidth / 2 + 1.5 * away * Math.cos(angle);
        places[i * 2 + 1] = 0.42 + 0.8 * away * Math.sin(angle);
        speeds[i * 2] = 0.2 + random.between(-0.03, 0.03);
        speeds[i * 2 + 1] = random.between(-0.05, 0.05);
    }
    // Long enough for the birds to fall in with each other
    for (let i = 0; i < 45; i++) move(1 / 20);

    return {
        places,
        speeds,
        get seconds() {
            return seconds;
        },
        get closeness() {
            return closeness;
        },
        set closeness(value) {
            closeness = value;
        },
        get restlessness() {
            return restlessness;
        },
        set restlessness(value) {
            restlessness = value;
        },
        get isHawkHere() {
            return hawkMs > 0;
        },
        get hawkX() {
            return hawkX;
        },
        get hawkY() {
            return hawkY;
        },
        get hawkHeading() {
            return hawkHeading;
        },

        sendHawk(x, y) {
            if (hawkMs <= 0) {
                // In from the farther side
                hawkX = x < skyWidth / 2 ? skyWidth + 0.08 : -0.08;
                hawkY = Math.max(0.05, y - 0.25);
                hawkHeading = Math.atan2(y - hawkY, x - hawkX);
            }
            hawkMs = HAWK_MS;
            targetX = x;
            targetY = y;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            const deltaSeconds = Math.min(deltaMs, 50) / 1000;
            if (hawkMs > 0) flyHawk(deltaMs, deltaSeconds);
            move(deltaSeconds);
        },
    };

    function flyHawk(deltaMs: number, deltaSeconds: number): void {
        const isLeaving = hawkMs < HAWK_LEAVES_MS;
        // It stays until it's out of the picture
        const isInSight = hawkX > -0.1 && hawkX < skyWidth + 0.1 && hawkY > -0.1;
        hawkMs = Math.max(isLeaving && isInSight ? 1 : 0, hawkMs - deltaMs);
        const wanted = isLeaving
            ? Math.atan2(-0.6, Math.cos(hawkHeading) >= 0 ? 1 : -1)
            : Math.atan2(targetY - hawkY, targetX - hawkX);
        const off = Math.atan2(Math.sin(wanted - hawkHeading), Math.cos(wanted - hawkHeading));
        hawkHeading += Math.max(-4.2, Math.min(4.2, off * 6)) * deltaSeconds;
        hawkX += Math.cos(hawkHeading) * HAWK_SPEED * deltaSeconds;
        hawkY += Math.sin(hawkHeading) * HAWK_SPEED * deltaSeconds;
    }

    function move(deltaSeconds: number): void {
        seconds += deltaSeconds;
        countBirds();
        const time = seconds + phase;
        const roostX = skyWidth * (0.5 + 0.17 * Math.sin(time * 0.23) + 0.06 * Math.sin(time * 0.61));
        const roostY = 0.42 + 0.12 * Math.sin(time * 0.31 + 1) + 0.05 * Math.sin(time * 0.83);
        const crowding = 0.0052 - 0.0040 * closeness;
        const pull = 0.45 + 1.5 * closeness;
        const whim = 0.12 + 1.1 * restlessness;
        const isScared = hawkMs > 0;
        for (let i = 0; i < BIRD_COUNT; i++) {
            const x = places[i * 2];
            const y = places[i * 2 + 1];
            let speedX = speeds[i * 2];
            let speedY = speeds[i * 2 + 1];
            // Reads the four squares round it, so that nothing jumps as it crosses from one to the next
            const atX = Math.max(0, Math.min(columns - 2.001, (x + MARGIN) / SQUARE - 0.5));
            const atY = Math.max(0, Math.min(rows - 2.001, (y + MARGIN) / SQUARE - 0.5));
            const column = Math.floor(atX);
            const row = Math.floor(atY);
            const partX = atX - column;
            const partY = atY - row;
            const at = row * columns + column;
            const w00 = (1 - partX) * (1 - partY);
            const w10 = partX * (1 - partY);
            const w01 = (1 - partX) * partY;
            const w11 = partX * partY;
            const c00 = counts[at];
            const c10 = counts[at + 1];
            const c01 = counts[at + columns];
            const c11 = counts[at + columns + 1];
            const count = c00 * w00 + c10 * w10 + c01 * w01 + c11 * w11 + 0.001;
            const flowX = (flowsX[at] * w00 + flowsX[at + 1] * w10 + flowsX[at + columns] * w01 + flowsX[at + columns + 1] * w11) / count;
            const flowY = (flowsY[at] * w00 + flowsY[at + 1] * w10 + flowsY[at + columns] * w01 + flowsY[at + columns + 1] * w11) / count;
            // Away from where it's crowded
            const slopeX = (c10 - c00) * (1 - partY) + (c11 - c01) * partY;
            const slopeY = (c01 - c00) * (1 - partX) + (c11 - c10) * partX;
            let forceX = (flowX - speedX) * 3.2 - slopeX * crowding * 4;
            let forceY = (flowY - speedY) * 3.2 - slopeY * crowding * 4;
            // Back toward the roost, more the farther it is
            const homeX = roostX - x;
            const homeY = roostY - y;
            forceX += homeX * pull * 0.95;
            forceY += homeY * pull * 1.9;
            // It turns back before the edges of the picture, and well before the ground
            if (x < 0.16) forceX += (0.16 - x) * 9;
            else if (x > skyWidth - 0.16) forceX -= (x - skyWidth + 0.16) * 9;
            if (y < 0.14) forceY += (0.14 - y) * 9;
            else if (y > 0.74) forceY -= (y - 0.74) * 12;
            // Gusts that many birds share, and a whim of its own
            const own = i * 2.399;
            forceX += whim * 0.32 * (Math.sin(y * 9 + time * 1.1) + 0.6 * Math.sin(own + time * 2.3));
            forceY += whim * 0.32 * (Math.sin(x * 8 - time * 0.9) + 0.6 * Math.cos(own * 1.7 + time * 2.7));
            if (isScared) {
                const dx = x - hawkX;
                const dy = y - hawkY;
                const near = dx * dx + dy * dy;
                if (near < HAWK_REACH * HAWK_REACH) {
                    const away = Math.sqrt(near) + 0.001;
                    const fright = (6.5 * (1 - away / HAWK_REACH)) / away;
                    forceX += dx * fright;
                    forceY += dy * fright;
                }
            }
            speedX += forceX * deltaSeconds;
            speedY += forceY * deltaSeconds;
            // A bird can't stop in the air, or go faster than it can fly
            const speed = Math.sqrt(speedX * speedX + speedY * speedY) + 1e-6;
            const wanted = Math.max(MIN_SPEED, Math.min(MAX_SPEED, speed));
            speedX *= wanted / speed;
            speedY *= wanted / speed;
            speeds[i * 2] = speedX;
            speeds[i * 2 + 1] = speedY;
            places[i * 2] = x + speedX * deltaSeconds;
            places[i * 2 + 1] = y + speedY * deltaSeconds;
        }
    }

    /** Counts the birds in each square, and then shares each square's count with those round it. */
    function countBirds(): void {
        counts.fill(0);
        flowsX.fill(0);
        flowsY.fill(0);
        for (let i = 0; i < BIRD_COUNT; i++) {
            const column = Math.floor((places[i * 2] + MARGIN) / SQUARE);
            const row = Math.floor((places[i * 2 + 1] + MARGIN) / SQUARE);
            if (column < 0 || row < 0 || column >= columns || row >= rows) continue;
            const at = row * columns + column;
            counts[at]++;
            flowsX[at] += speeds[i * 2];
            flowsY[at] += speeds[i * 2 + 1];
        }
        blur(counts);
        blur(flowsX);
        blur(flowsY);
    }

    function blur(values: Float32Array): void {
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const at = row * columns + column;
                scratch[at] = 0.5 * values[at] + 0.25 * (values[column > 0 ? at - 1 : at] + values[column < columns - 1 ? at + 1 : at]);
            }
        }
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const at = row * columns + column;
                values[at] = 0.5 * scratch[at] + 0.25 * (scratch[row > 0 ? at - columns : at] + scratch[row < rows - 1 ? at + columns : at]);
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SQUARE = 0.045;
const MARGIN = 0.4;
const MIN_SPEED = 0.13;
const MAX_SPEED = 0.42;
const HAWK_SPEED = 0.62;
const HAWK_REACH = 0.24;
const HAWK_MS = 7000;
const HAWK_LEAVES_MS = 1800;
