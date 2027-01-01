/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, FlatMaterial, Geometry3D } from '@pixi/3d';
import { setUpdate } from '@mvtjs/pixi-3d';
import { createRandom } from '@mvtjs/game-kit/random';
import type { NightSky } from '../data';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface NightSkyViewBindings {
    readonly sky: NightSky;
    readonly isShown: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The stars on the inside of a dome, and again below the floor, which shows
 * them as a pool would. They turn slowly round the top of the dome, as the
 * real ones turn round the pole star. That's presentation state.
 */
export function NightSkyView({ sky, isShown }: NightSkyViewBindings): Container3D {
    const { dome } = sky;
    const stars = createStarsGeometry(sky);
    const light = new FlatMaterial({ baseColor: 0xffffff, vertexColors: true, extraBits: [UNDO_ACES_BIT] });
    let turn = 0;
    const view = (
        <group x={dome.x} z={dome.z} rotationY={() => turn} visible={isShown} owns={[stars, light]}>
            <mesh geometry={stars} material={light} castShadow={false} />
        </group>
    );
    setUpdate(view, (deltaMs) => {
        turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const TURN_MS = 600_000;
/** How far inside the dome the stars are. */
const INSET = 0.04;
/** The size of the faintest star and of the brightest, in metres. */
const SMALLEST = 0.008;
const LARGEST = 0.028;
/** The colours of real stars, from the coolest to the hottest. */
const COLOURS: readonly (readonly [number, number, number])[] = [[1, 0.78, 0.58], [1, 0.92, 0.8], [1, 1, 1], [0.76, 0.86, 1]];

/** Creates every star as a small diamond that faces the middle of the room, and its reflection as far below the floor. */
function createStarsGeometry({ dome: { radius, base, rise }, starCount }: NightSky): Geometry3D {
    const random = createRandom({ seed: STAR_SEED });
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i < starCount; i++) {
        const angle = random.next() * 2 * Math.PI;
        // How far out it is from the middle, so that they're spread evenly over the floor
        const out = Math.sqrt(random.next()) * 0.985;
        const [x, z] = [Math.cos(angle) * out * (radius - INSET), Math.sin(angle) * out * (radius - INSET)];
        const y = base + (rise - INSET) * Math.sqrt(1 - out * out);
        // Many are faint, and a few are bright
        const strength = random.next() ** 4;
        const size = SMALLEST + (LARGEST - SMALLEST) * strength;
        const colour = COLOURS[Math.floor(random.next() * COLOURS.length)].map((part) => part * (0.45 + 0.55 * strength));
        addStar(x, y, z, size, colour);
        addStar(x, -y, z, size, colour.map((part) => part * REFLECTED_SHARE));
    }
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array((positions.length / 3) * 2),
        colors: new Float32Array(colors),
        indices: new Uint32Array(indices),
    });

    function addStar(x: number, y: number, z: number, size: number, colour: readonly number[]): void {
        // The way from the star to a visitor's eyes, or for a reflection, to where they'd be reflected
        const length = Math.hypot(x, y, z);
        const [toX, toY, toZ] = [-x / length, -y / length, -z / length];
        const level = Math.hypot(toX, toZ) || 1;
        const across = [-toZ / level, 0, toX / level];
        const up = [across[2] * -toY, across[2] * toX - across[0] * toZ, across[0] * toY];
        const first = positions.length / 3;
        for (const [side, rise] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
            positions.push(x + (across[0] * side + up[0] * rise) * size, y + (across[1] * side + up[1] * rise) * size, z + (across[2] * side + up[2] * rise) * size);
            normals.push(toX, toY, toZ);
            colors.push(...colour, 1);
        }
        // It shows from both sides, so it doesn't matter which way round its corners go
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3, first, first + 2, first + 1, first, first + 3, first + 2);
    }
}

const STAR_SEED = 125;
/** How bright a star's reflection is, beside the star. */
const REFLECTED_SHARE = 0.75;
