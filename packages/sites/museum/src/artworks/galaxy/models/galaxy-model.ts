import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the arms are: the same stars for good, or a wave that stars pass through. */
export type GalaxyArmKind = 'stars' | 'waves';

export const GALAXY_ARM_KINDS: readonly GalaxyArmKind[] = ['stars', 'waves'];
export const STAR_COUNT = 9000;

/**
 * A galaxy, whose stars go round its middle. The ones further in come round
 * sooner. So arms that are made of stars wind up, and once they're wound
 * tight, the galaxy fades and starts again. Arms that are waves keep their
 * shape.
 */
export interface GalaxyModel {
    /** How far each star is from the middle, where 1 is the edge. */
    readonly radii: Float32Array;
    /** Where round the middle each star started, in radians from the arm that it's closest to. */
    readonly turns: Float32Array;
    /** A number from 0 to 1 for each star, for its colour and its size. */
    readonly kinds: Float32Array;
    armKind: GalaxyArmKind;
    /** How long it has been turning, in its own time. */
    readonly age: number;
    /** How brightly it shines, from 0 to 1. It fades between one start and the next. */
    readonly light: number;
    /** How fast its time goes, where 1 is as usual. */
    speed: number;
    /** How far it's tilted away from the viewer, in radians, and turned round. */
    readonly tilt: number;
    readonly spin: number;
    /** Tilts and turns it. */
    readonly tiltBy: (tilt: number, spin: number) => void;
    /** Puts every star back where it started. */
    readonly unwind: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GalaxyModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createGalaxyModel({ random }: GalaxyModelOptions): GalaxyModel {
    const radii = new Float32Array(STAR_COUNT);
    const turns = new Float32Array(STAR_COUNT);
    const kinds = new Float32Array(STAR_COUNT);
    for (let i = 0; i < STAR_COUNT; i++) {
        // Crowded in the middle, and thinning toward the edge
        radii[i] = Math.min(1.15, -Math.log(1 - 0.95 * random.next()) * 0.38 + 0.012);
        turns[i] = random.between(0, 2 * Math.PI);
        kinds[i] = random.next();
    }
    let armKind: GalaxyArmKind = 'stars';
    let age = 0;
    let light = 0;
    let isFading = false;
    let speed = 1;
    let tilt = 0.85;
    let spin = random.between(0, 2 * Math.PI);

    return {
        radii,
        turns,
        kinds,
        get armKind() {
            return armKind;
        },
        set armKind(value) {
            armKind = value;
            isFading = false;
            age = 0;
        },
        get age() {
            return age;
        },
        get light() {
            return light;
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },
        get tilt() {
            return tilt;
        },
        get spin() {
            return spin;
        },
        tiltBy(tiltChange, spinChange) {
            tilt = Math.max(0, Math.min(MOST_TILT, tilt + tiltChange));
            spin = (spin + spinChange) % (2 * Math.PI);
        },
        unwind() {
            isFading = true;
        },

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            age += deltaSeconds * speed;
            if (armKind === 'stars' && age > WOUND_UP_AGE) isFading = true;
            light = isFading ? Math.max(0, light - deltaSeconds / FADE_SECONDS) : Math.min(1, light + deltaSeconds / FADE_SECONDS);
            if (isFading && light === 0) {
                isFading = false;
                age = 0;
            }
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const MOST_TILT = 1.35;
const FADE_SECONDS = 1.4;
/** By this age, the arms of stars are wound too tight to see. */
const WOUND_UP_AGE = 70;
