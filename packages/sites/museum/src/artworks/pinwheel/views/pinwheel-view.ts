import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { PinwheelModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PinwheelViewBindings {
    /** A fixed value. The view reads all of it, and a drag round the middle of the picture turns it. */
    readonly model: PinwheelModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the pinwheel with a shader. A drag turns it, as if by its rim. */
export function PinwheelView({ model, width, height }: PinwheelViewBindings): Container {
    const picture = createShaderPicture({ name: 'pinwheel', width, height, numbers: ['uAnswers', 'uTwist', 'uTurn'], fragment: FRAGMENT });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'grab';
    // Where the pointer was, as an angle round the middle of the picture
    let lastAngle = 0;
    const findAngle = (x: number, y: number): number => Math.atan2(y - height / 2, x - width / 2);
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            lastAngle = findAngle(x, y);
            model.hold();
        },
        onMoved: (x, y) => {
            const angle = findAngle(x, y);
            // The short way round, where the angle jumps from one end to the other
            model.turnBy(Math.atan2(Math.sin(angle - lastAngle), Math.cos(angle - lastAngle)));
            lastAngle = angle;
        },
        onReleased: model.release,
    });
    setRefresh(view, () => {
        picture.setNumber('uAnswers', model.answerCount);
        picture.setNumber('uTwist', model.twist);
        picture.setNumber('uTurn', model.turn);
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const float TAU = 6.28318;

vec3 paintAnswer(float answer) {
    // Paper colours, one for each answer
    if (answer < 0.5) return vec3(0.86, 0.29, 0.20);
    if (answer < 1.5) return vec3(0.95, 0.70, 0.25);
    if (answer < 2.5) return vec3(0.16, 0.50, 0.52);
    if (answer < 3.5) return vec3(0.93, 0.87, 0.75);
    if (answer < 4.5) return vec3(0.20, 0.26, 0.46);
    return vec3(0.52, 0.66, 0.42);
}

vec3 paint(vec2 at) {
    vec2 p = (at - 0.5) * 3.0;
    float c = cos(uTurn);
    float s = sin(uTurn);
    vec2 z = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
    vec2 twist = vec2(1.35, uTwist * 1.35) / uAnswers;
    float steps = 0.0;
    float lastSize = 1.0;
    for (int i = 0; i < 48; i++) {
        // One step of Newton's method is (z - z / z^n) / n, which is simplest by length and angle
        float size = max(length(z), 1e-4);
        float angle = atan(z.y, z.x) * (1.0 - uAnswers);
        vec2 stepBack = z - pow(size, 1.0 - uAnswers) * vec2(cos(angle), sin(angle));
        stepBack = vec2(twist.x * stepBack.x - twist.y * stepBack.y, twist.x * stepBack.y + twist.y * stepBack.x);
        z -= stepBack;
        float stepSize = length(stepBack);
        if (stepSize < 0.001) {
            // How far through its last step it settled, so the shading has no edges of its own
            steps += log(0.001 / max(stepSize, 1e-9)) / log(stepSize / max(lastSize, 1e-9));
            break;
        }
        lastSize = stepSize;
        steps += 1.0;
    }
    float answer = mod(floor(atan(z.y, z.x) / TAU * uAnswers + 0.5) + uAnswers, uAnswers);
    float shade = exp(-0.055 * max(steps - 4.0, 0.0));
    return paintAnswer(answer) * (0.12 + 0.88 * shade);
}
`;
