import { type Container3D, type Pointer3DEvent, Ray } from '@pixi/3d';
import { listenToPointerLoss } from '@mvtjs/game-kit/input/pixi';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TurningOptions {
    /** What the visitor takes hold of. It turns round an upright axis through its origin. */
    readonly target: Container3D;
    /** How far out from the axis its surface is, in metres. */
    readonly radius: number;
    /** The visitor took hold of it, or let it go. */
    readonly onHeldChanged: (isHeld: boolean) => void;
    /** The visitor turned it by `radians`, counterclockwise as seen from above for more than 0. */
    readonly onTurned: (radians: number) => void;
}

/** Follows a pointer that turns something. */
export interface TurningListener {
    /** Sets whether the target receives presses. While it doesn't, they pass through to what's behind it. A turn that has started continues until it's let go. */
    readonly setEnabled: (isEnabled: boolean) => void;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Lets the visitor turn something in the 3D scene by hand, with the mouse or
 * a finger, as a potter turns a wheel. The place that they press on its
 * front stays under the pointer as they drag. Only the primary button turns
 * it, and that press stops there. So a drag with another button still looks
 * round.
 *
 * Its relays fire from the browser's pointer events, between frames.
 */
export function listenToTurning({ target, radius, onHeldChanged, onTurned }: TurningOptions): TurningListener {
    const ray = new Ray();
    let isEnabled = false;
    let pointerId: number | undefined;
    /** How far to the right of the axis the pointer was last, in metres. */
    let lastAside = 0;

    target.eventMode = 'none';
    target.cursor = 'pointer';
    target.on('pointerdown', (e: Pointer3DEvent) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        if (pointerId !== undefined) return;
        pointerId = e.pointerId;
        lastAside = measureAside(e);
        onHeldChanged(true);
    });
    target.on('globalpointermove', (e: Pointer3DEvent) => {
        if (e.pointerId !== pointerId) return;
        const aside = measureAside(e);
        const radians = (aside - lastAside) / radius;
        lastAside = aside;
        onTurned(radians);
    });
    target.on('pointerup', release);
    target.on('pointerupoutside', release);
    listenToPointerLoss({ target, pointerId: () => pointerId, onLost: letGo });

    return {
        setEnabled(enabled) {
            isEnabled = enabled;
            updateEventMode();
        },
    };

    function release(e: Pointer3DEvent): void {
        if (e.pointerId === pointerId) letGo();
    }

    function letGo(): void {
        pointerId = undefined;
        updateEventMode();
        onHeldChanged(false);
    }

    function updateEventMode(): void {
        const mode = isEnabled || pointerId !== undefined ? 'static' : 'none';
        if (target.eventMode !== mode) target.eventMode = mode;
    }

    /** Measures how far to the right of the axis the pointer passes, in metres, as the visitor sees it. */
    function measureAside(e: Pointer3DEvent): number {
        const { view3d } = target;
        if (view3d === null) return lastAside;
        view3d.screenToRay(e.global, ray, true);
        const { origin, direction } = ray;
        const { x, z } = target.getGlobalPosition();
        const level = Math.hypot(direction.x, direction.z);
        return level === 0 ? lastAside : ((origin.x - x) * -direction.z + (origin.z - z) * direction.x) / level;
    }
}
