import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { MOST_ANSWERS, type PinwheelModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PinwheelViewBindings {
    /** A fixed value. The view reads all of it. A drag moves one of the answers, or turns the picture. */
    readonly model: PinwheelModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the pinwheel with a shader, and a ring round each answer. A drag on a ring moves its answer, and one anywhere else turns the picture, as if by its rim. */
export function PinwheelView({ model, width, height }: PinwheelViewBindings): Container {
    const picture = createShaderPicture({ name: 'pinwheel', width, height, numbers: ['uAnswers', 'uTwist', 'uTurn'], tripleLists: { uPlaces: MOST_ANSWERS }, fragment: FRAGMENT });
    const places = new Float32Array(MOST_ANSWERS * 3);
    const pixelsPerUnit = height / SPAN;
    const ringSize = height * 0.017;
    const rings = Array.from({ length: MOST_ANSWERS }, () => (
        new Graphics().circle(0, 0, ringSize).stroke({ color: 0x1c1a24, alpha: 0.6, width: ringSize * 0.75 }).circle(0, 0, ringSize).stroke({ color: 0xffffff, width: ringSize * 0.35 })
    ));
    const view = new Container({ children: [picture.view, ...rings] });
    view.cursor = 'grab';
    /** The answer that the pointer is holding. */
    let heldAnswer: number | undefined;
    // How far that answer is from the pointer, in pixels
    let offX = 0;
    let offY = 0;
    // Where the pointer was, as an angle round the middle of the picture
    let lastAngle = 0;
    const findAngle = (x: number, y: number): number => Math.atan2(y - height / 2, x - width / 2);
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            model.hold();
            lastAngle = findAngle(x, y);
            heldAnswer = findAnswerUnder(x, y);
            if (heldAnswer === undefined) return;
            offX = findRingX(heldAnswer) - x;
            offY = findRingY(heldAnswer) - y;
        },
        onMoved: (x, y) => {
            if (heldAnswer !== undefined) {
                const acrossX = (x + offX - width / 2) / pixelsPerUnit;
                const downY = (y + offY - height / 2) / pixelsPerUnit;
                const cos = Math.cos(model.turn);
                const sin = Math.sin(model.turn);
                model.moveAnswerTo(heldAnswer, cos * acrossX + sin * downY, cos * downY - sin * acrossX);
                return;
            }
            const angle = findAngle(x, y);
            // The short way round, where the angle jumps from one end to the other
            model.turnBy(Math.atan2(Math.sin(angle - lastAngle), Math.cos(angle - lastAngle)));
            lastAngle = angle;
        },
        onReleased: () => {
            heldAnswer = undefined;
            model.release();
        },
    });
    setRefresh(view, () => {
        for (let i = 0; i < MOST_ANSWERS; i++) {
            places[i * 3] = model.answers[i * 2];
            places[i * 3 + 1] = model.answers[i * 2 + 1];
            rings[i].visible = i < model.answerCount;
            rings[i].position.set(findRingX(i), findRingY(i));
        }
        picture.setTripleList('uPlaces', places);
        picture.setNumber('uAnswers', model.answerCount);
        picture.setNumber('uTwist', model.twist);
        picture.setNumber('uTurn', model.turn);
        picture.apply();
    });
    return view;

    // Where an answer's ring is, in pixels, once the picture has turned
    function findRingX(answer: number): number {
        const { answers, turn } = model;
        return width / 2 + pixelsPerUnit * (Math.cos(turn) * answers[answer * 2] - Math.sin(turn) * answers[answer * 2 + 1]);
    }

    function findRingY(answer: number): number {
        const { answers, turn } = model;
        return height / 2 + pixelsPerUnit * (Math.sin(turn) * answers[answer * 2] + Math.cos(turn) * answers[answer * 2 + 1]);
    }

    /** Returns the answer whose ring is closest to the pointer, if it's close enough to mean it. */
    function findAnswerUnder(x: number, y: number): number | undefined {
        let nearest: number | undefined;
        let least = height * 0.06;
        for (let i = 0; i < model.answerCount; i++) {
            const distance = Math.hypot(findRingX(i) - x, findRingY(i) - y);
            if (distance >= least) continue;
            least = distance;
            nearest = i;
        }
        return nearest;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the plane the picture is tall, as the shader measures it too. */
const SPAN = 3;

const FRAGMENT = `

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
    vec2 p = (at - 0.5) * ${SPAN}.0;
    float c = cos(uTurn);
    float s = sin(uTurn);
    vec2 z = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
    vec2 twist = vec2(1.35, uTwist * 1.35);
    int answers = int(uAnswers + 0.5);
    float steps = 0.0;
    float lastSize = 1.0;
    for (int i = 0; i < 48; i++) {
        // One step of Newton's method is 1 over the sum of 1 / (z - answer), for every answer
        vec2 sum = vec2(0.0);
        for (int k = 0; k < answers; k++) {
            vec2 off = z - uPlaces[k].xy;
            sum += vec2(off.x, -off.y) / max(dot(off, off), 1e-12);
        }
        vec2 stepBack = vec2(sum.x, -sum.y) / max(dot(sum, sum), 1e-12);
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
    float answer = 0.0;
    float least = 1e9;
    for (int k = 0; k < answers; k++) {
        float away = distance(z, uPlaces[k].xy);
        if (away < least) {
            least = away;
            answer = float(k);
        }
    }
    float shade = exp(-0.055 * max(steps - 4.0, 0.0));
    return paintAnswer(answer) * (0.12 + 0.88 * shade);
}
`;
