// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A pendulum clock's escapement. The wheel is always pushed round clockwise,
 * and the anchor, which rocks with the pendulum, stops it with one arm or
 * the other. Each time the pendulum swings through the middle, a tooth slides
 * across the sloping end of an arm. That pushes the pendulum along, and lets
 * the wheel round by half a tooth.
 *
 * So the pendulum keeps the wheel in time, and the wheel keeps the pendulum
 * going. When the visitor holds the pendulum still, both stop. Let go
 * straight down, it stays there: the wheel's push is too weak to start it.
 */
export interface ClockModel {
    /** How far the pendulum is from hanging straight down, in radians, to the right for more than 0. */
    readonly angle: number;
    /** How far round the wheel has gone since the start, in radians, clockwise. */
    readonly wheelAngle: number;
    /** How many times a tooth has landed on the anchor. That's what ticks. */
    readonly beatCount: number;
    /** How long the pendulum is, in metres. */
    length: number;
    /** Holds the pendulum at an angle, in radians. */
    readonly holdAt: (angle: number) => void;
    readonly letGo: () => void;
    /** Starts it swinging again. */
    readonly push: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the clock, already going. */
export function createClockModel(): ClockModel {
    let angle = USUAL_SWING;
    /** In radians a second. */
    let speed = 0;
    let length = LONGEST_PENDULUM;
    let heldAt: number | undefined;
    /** How many half teeth have gone by. The left arm stops the wheel after an even number of them, and the right one after an odd number. */
    let halfTeeth = 0;

    return {
        get angle() {
            return angle;
        },
        get wheelAngle() {
            return halfTeeth * HALF_TOOTH + findShareAcross() * SLIDE;
        },
        get beatCount() {
            return halfTeeth;
        },
        get length() {
            return length;
        },
        set length(value) {
            length = value;
        },
        holdAt(value) {
            heldAt = Math.min(MOST_SWING, Math.max(-MOST_SWING, value));
        },
        letGo() {
            heldAt = undefined;
        },
        push() {
            heldAt = undefined;
            speed = (speed < 0 ? -1 : 1) * USUAL_SWING * Math.sqrt(GRAVITY / length);
        },
        update(deltaMs) {
            if (deltaMs === 0) return;
            const steps = Math.ceil(deltaMs / STEP_MS);
            const seconds = deltaMs / 1000 / steps;
            // The hand moves it to where it's held, a little of the way in each step, so that it passes every angle between
            const handSpeed = heldAt === undefined ? 0 : (heldAt - angle) / (deltaMs / 1000);
            for (let i = 0; i < steps; i++) {
                if (heldAt === undefined) swing(seconds);
                else speed = handSpeed;
                angle += speed * seconds;
                letTeethBy();
            }
        },
    };

    function swing(seconds: number): void {
        const pull = GRAVITY / length;
        const share = findShareAcross();
        // The left arm is pushed up, which sends the pendulum left, and the right arm sends it right
        const push = share > 0 && share < 1 ? (isOnLeft() ? -PUSH : PUSH) : 0;
        speed += (pull * (push - angle) - 2 * DRAG * Math.sqrt(pull) * speed) * seconds;
    }

    function letTeethBy(): void {
        if (findShareAcross() >= 1) halfTeeth++;
    }

    function isOnLeft(): boolean {
        return halfTeeth % 2 === 0;
    }

    /** Returns how far across the end of an arm the tooth has slid, from 0, while the arm still stops it, to 1, as it falls clear. */
    function findShareAcross(): number {
        const turned = isOnLeft() ? -angle : angle;
        return Math.min(1, Math.max(0, (turned + RELEASE_ANGLE) / (2 * RELEASE_ANGLE)));
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** With thirty teeth, and a pendulum that takes a second for each swing, the wheel goes round once a minute. */
export const TOOTH_COUNT = 30;
/** How far each side of the middle a tooth is on the end of an arm, in radians. */
export const RELEASE_ANGLE = 0.046;
/** How far the wheel goes as a tooth slides across the end of an arm. It falls the rest of half a tooth, onto the other arm. */
export const SLIDE = (Math.PI / TOOTH_COUNT) * 0.875;
/** The length of a pendulum that takes a second for each swing, and of the shortest one here. */
export const LONGEST_PENDULUM = 0.994;
export const SHORTEST_PENDULUM = 0.6;
/** The furthest that a visitor can pull it to one side. */
export const MOST_SWING = 0.2;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const HALF_TOOTH = Math.PI / TOOTH_COUNT;
const GRAVITY = 9.81;
const STEP_MS = 2;
/** How far it swings to each side once it has settled. */
const USUAL_SWING = 2.3 * RELEASE_ANGLE;
/** How quickly the swing would die away without the wheel, as a share of what would stop it dead. */
const DRAG = 0.016;
/** How hard the wheel pushes: by itself, it would hold the pendulum this far to one side. It makes up for what the drag takes from the usual swing. */
const PUSH = (2 * Math.PI * DRAG * USUAL_SWING ** 2) / (4 * RELEASE_ANGLE);
