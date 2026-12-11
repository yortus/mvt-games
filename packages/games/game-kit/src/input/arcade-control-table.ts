import type { ArcadeControl } from './arcade-controls';
import type { ControlTable } from './control-table';

/**
 * The keys and the gamepad buttons for the arcade controls.
 *
 * The keys are the arrows or WASD, then Space, E and Enter. Shift isn't one
 * of them. Windows offers Sticky Keys once Shift is tapped five times, which
 * would interrupt a game.
 *
 * The buttons are the d-pad, which either stick holds too, then A or a
 * trigger, B or a shoulder button, and Back. With a stick, a trigger and a
 * shoulder button on each side, the player can steer with either hand.
 */
export const ARCADE_CONTROL_TABLE: ControlTable<ArcadeControl> = {
    left: { keys: ['ArrowLeft', 'a'], buttons: ['left'] },
    right: { keys: ['ArrowRight', 'd'], buttons: ['right'] },
    up: { keys: ['ArrowUp', 'w'], buttons: ['up'] },
    down: { keys: ['ArrowDown', 's'], buttons: ['down'] },
    primary: { keys: [' '], buttons: ['a', 'right-trigger', 'left-trigger'] },
    secondary: { keys: ['e'], buttons: ['b', 'right-shoulder', 'left-shoulder'] },
    restart: { keys: ['Enter'], buttons: ['back'] },
};
