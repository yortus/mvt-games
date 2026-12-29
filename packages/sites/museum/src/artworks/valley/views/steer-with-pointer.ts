import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import type { ValleyFlightModel } from '../models';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Lets the visitor steer while they press on a picture, toward the side of it that they press. It steers itself again once they let go. */
export function steerWithPointer(picture: Container, width: number, flight: ValleyFlightModel): void {
    picture.cursor = 'pointer';
    const steerToward = (x: number): void => {
        flight.steering = Math.max(-1, Math.min(1, (x / width - 0.5) * 2.4));
    };
    const letGo = (): void => {
        flight.steering = undefined;
    };
    listenToPointer({ target: picture, onPressed: steerToward, onMoved: steerToward, onReleased: letGo });
}
