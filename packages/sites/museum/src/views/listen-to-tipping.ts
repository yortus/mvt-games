import { type Container3D, type Pointer3DEvent, Ray } from '@pixi/3d';
import { listenToPointerLoss } from '@mvtjs/game-kit/input/pixi';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TippingOptions {
    /** What a press has to land on. The rods are level round its origin, side by side along its x axis, and each reaches along z. */
    readonly target: Container3D;
    /** How far each end of a rod is from the wire that it's fixed to, in metres. */
    readonly reach: number;
    /** The visitor took hold of a rod, `x` metres along the row from its middle. */
    readonly onHeld: (x: number) => void;
    /** The visitor tipped it by `radians`, with the end toward them going up for more than 0. */
    readonly onTipped: (radians: number) => void;
    readonly onLetGo: () => void;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Lets the visitor take hold of one rod in a row, with the mouse or a finger,
 * and tip it up or down. They can hold either end. Only the primary button
 * does it, and that press stops there. So a drag with another button still
 * looks round.
 *
 * Its relays fire from the browser's pointer events, between frames.
 */
export function listenToTipping({ target, reach, onHeld, onTipped, onLetGo }: TippingOptions): void {
    const ray = new Ray();
    let pointerId: number | undefined;
    /** How high the pointer was last, over the end of the rod that's held, and which end that is: 1 for the near one, or -1. */
    let lastHeight = 0;
    let end = 1;

    target.on('pointerdown', (e: Pointer3DEvent) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        if (pointerId !== undefined || !castRay(e)) return;
        pointerId = e.pointerId;
        const { origin, direction } = ray;
        const middle = target.getGlobalPosition();
        // Where the pointer meets the level that the rods are at. Below them, or beyond them, it's their near ends that it's over
        const far = (middle.y - origin.y) / direction.y;
        const z = origin.z + direction.z * far - middle.z;
        const isOverRods = far > 0 && Math.abs(z) <= reach;
        end = isOverRods && z < 0 ? -1 : 1;
        const at = isOverRods ? far : (middle.z + reach - origin.z) / direction.z;
        lastHeight = measureHeight();
        onHeld(origin.x + direction.x * at - middle.x);
    });
    target.on('globalpointermove', (e: Pointer3DEvent) => {
        if (e.pointerId !== pointerId || !castRay(e)) return;
        const height = measureHeight();
        const radians = (end * (height - lastHeight)) / reach;
        lastHeight = height;
        onTipped(radians);
    });
    target.on('pointerup', release);
    target.on('pointerupoutside', release);
    listenToPointerLoss({ target, pointerId: () => pointerId, onLost: letGo });

    function release(e: Pointer3DEvent): void {
        if (e.pointerId === pointerId) letGo();
    }

    function letGo(): void {
        pointerId = undefined;
        onLetGo();
    }

    function castRay(e: Pointer3DEvent): boolean {
        const { view3d } = target;
        if (view3d === null) return false;
        view3d.screenToRay(e.global, ray, true);
        return ray.direction.z !== 0;
    }

    /** Measures how high the pointer is where it passes the end that's held. */
    function measureHeight(): number {
        const { origin, direction } = ray;
        return origin.y + (direction.y * (target.getGlobalPosition().z + end * reach - origin.z)) / direction.z;
    }
}
