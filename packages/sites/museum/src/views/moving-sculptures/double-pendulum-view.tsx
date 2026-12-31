/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CubeGeometry, CylinderGeometry, Material3D } from '@pixi/3d';
import { setUpdate } from '@mvtjs/pixi-3d';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface DoublePendulumViewBindings {
    readonly x: number;
    /** The height of its foot. */
    readonly y: number;
    readonly z: number;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Three pendulums side by side on one axle, each with a second one hanging
 * from its end. They're let go together, and for a few seconds they swing as
 * one. But one of them starts a hair higher than the next, and that soon
 * decides everything: they part, and never agree again. After a while,
 * they're brought back up to start once more.
 */
export function DoublePendulumView({ x, y, z, isShown }: DoublePendulumViewBindings): Container3D {
    const post = new CylinderGeometry({ radiusTop: 0.022, radiusBottom: 0.03, height: AXLE_HEIGHT, radialSegments: 16 });
    const axle = new CylinderGeometry({ radiusTop: 0.014, radiusBottom: 0.014, height: 2 * POST_OUT + 0.06, radialSegments: 12 });
    const arm = new CubeGeometry({ width: 0.02, height: ARM_LENGTH, depth: 0.034 });
    const weight = new CylinderGeometry({ radiusTop: 0.062, radiusBottom: 0.062, height: 0.04, radialSegments: 32 });
    const steel = new Material3D({ baseColor: 0x3a3d42, roughness: 0.4 });
    const enamels = COLOURS.map((baseColor) => new Material3D({ baseColor, roughness: 0.35 }));

    // Presentation state: each pendulum's two angles from straight down, how fast each one changes, and how long this swing has gone on
    const swings = COLOURS.map(() => new Float64Array(4));
    let swingMs = 0;
    /** Where they were as they started to be brought back up. */
    const lifted = COLOURS.map(() => new Float64Array(2));
    startSwing();

    const view = (
        <group x={x} y={y} z={z} visible={isShown} owns={[post, axle, arm, weight, steel, ...enamels]}>
            {[-1, 1].map((side) => <mesh geometry={post} material={steel} castShadow={false} x={side * POST_OUT} y={AXLE_HEIGHT / 2} />)}
            <mesh geometry={axle} material={steel} castShadow={false} y={AXLE_HEIGHT} rotationZ={Math.PI / 2} />
            {swings.map((swing, i) => (
                // The arms turn round the axle, which runs along x
                <group x={(i - 1) * GAP} y={AXLE_HEIGHT} rotationX={() => -swing[0]}>
                    <mesh geometry={arm} material={enamels[i]} castShadow={false} y={-ARM_LENGTH / 2} />
                    <group x={0.026} y={-ARM_LENGTH} rotationX={() => swing[0] - swing[1]}>
                        <mesh geometry={weight} material={steel} castShadow={false} rotationZ={Math.PI / 2} />
                        <mesh geometry={arm} material={enamels[i]} castShadow={false} y={-ARM_LENGTH / 2} />
                        <mesh geometry={weight} material={enamels[i]} castShadow={false} y={-ARM_LENGTH} rotationZ={Math.PI / 2} />
                    </group>
                </group>
            ))}
        </group>
    );
    setUpdate(view, (deltaMs) => {
        if (!isShown() || deltaMs === 0) return;
        swingMs += deltaMs;
        if (swingMs < SWING_MS) {
            const steps = Math.ceil(deltaMs / LONGEST_STEP_MS);
            for (let i = 0; i < swings.length; i++) {
                for (let step = 0; step < steps; step++) advanceSwing(swings[i], deltaMs / steps / 1000);
                lifted[i][0] = toNearestTurn(swings[i][0]);
                lifted[i][1] = toNearestTurn(swings[i][1]);
            }
        }
        else if (swingMs < SWING_MS + LIFT_MS) {
            const part = (swingMs - SWING_MS) / LIFT_MS;
            const share = part * part * (3 - 2 * part);
            for (let i = 0; i < swings.length; i++) {
                for (let joint = 0; joint < 2; joint++) swings[i][joint] = lifted[i][joint] * (1 - share) + START_ANGLES[joint] * share;
            }
        }
        else if (swingMs > SWING_MS + LIFT_MS + HOLD_MS) startSwing();
    });
    return view;

    function startSwing(): void {
        swingMs = 0;
        swings.forEach((swing, i) => swing.set([START_ANGLES[0] + i * HAIR, START_ANGLES[1], 0, 0]));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLOURS: readonly number[] = [0xe5484d, 0xf0b429, 0x2f86c9];
const AXLE_HEIGHT = 1.35;
const ARM_LENGTH = 0.42;
/** How far apart the three are along the axle, and how far out its two posts are. */
const GAP = 0.13;
const POST_OUT = 0.3;
const START_ANGLES: readonly [number, number] = [2.05, 2.35];
/** How much higher each one starts than the one before, in radians. */
const HAIR = 0.0004;
const SWING_MS = 42_000;
const LIFT_MS = 4000;
const HOLD_MS = 1800;
const LONGEST_STEP_MS = 4;
const GRAVITY = 9.81;
/** How much of its speed the bearings take each second. */
const FRICTION = 0.012;

const rates = [new Float64Array(4), new Float64Array(4), new Float64Array(4), new Float64Array(4)];
const midway = new Float64Array(4);

/** Moves a double pendulum on by a short step, with the fourth order Runge-Kutta method. */
function advanceSwing(swing: Float64Array, seconds: number): void {
    findRates(swing, rates[0]);
    stepFrom(swing, rates[0], seconds / 2);
    findRates(midway, rates[1]);
    stepFrom(swing, rates[1], seconds / 2);
    findRates(midway, rates[2]);
    stepFrom(swing, rates[2], seconds);
    findRates(midway, rates[3]);
    for (let i = 0; i < 4; i++) swing[i] += (seconds / 6) * (rates[0][i] + 2 * rates[1][i] + 2 * rates[2][i] + rates[3][i]);
}

function stepFrom(swing: Float64Array, rate: Float64Array, seconds: number): void {
    for (let i = 0; i < 4; i++) midway[i] = swing[i] + rate[i] * seconds;
}

/** Works out how fast the angles and their speeds change, for two equal weights on two equal arms with no weight of their own. */
function findRates([first, second, firstSpeed, secondSpeed]: Float64Array, out: Float64Array): void {
    const apart = first - second;
    const cos = Math.cos(apart);
    const sin = Math.sin(apart);
    const under = ARM_LENGTH * (2 - cos * cos);
    out[0] = firstSpeed;
    out[1] = secondSpeed;
    out[2] = (GRAVITY * (Math.sin(second) * cos - 2 * Math.sin(first)) - ARM_LENGTH * sin * (secondSpeed ** 2 + firstSpeed ** 2 * cos)) / under - FRICTION * firstSpeed;
    out[3] = (2 * GRAVITY * (Math.sin(first) * cos - Math.sin(second)) + ARM_LENGTH * sin * (2 * firstSpeed ** 2 + secondSpeed ** 2 * cos)) / under - FRICTION * secondSpeed;
}

/** Returns the same angle within half a turn of straight up, so that it's brought back up the short way. */
function toNearestTurn(angle: number): number {
    return angle - 2 * Math.PI * Math.round((angle - Math.PI) / (2 * Math.PI));
}
