import { Buffer, BufferUsage, Container, Geometry, GlProgram, Graphics, Mesh, Shader } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { PENDULUM_COUNT, type PendulumsModel, TRAIL_LENGTH } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PendulumsViewBindings {
    /** A fixed value. The view reads where every pendulum is, and a drag holds them by their tips. */
    readonly model: Pick<PendulumsModel, 'joints' | 'trails' | 'newestInTrail' | 'holdTipsAt' | 'release'>;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws a hundred double pendulums in light, each in a colour of its own,
 * with a trail that fades behind its tip. Where they swing as one, their
 * light adds up to white.
 *
 * Every line is a thin rectangle in one mesh, which is much faster than a
 * hundred lines drawn with `Graphics`.
 */
export function PendulumsView({ model, width, height }: PendulumsViewBindings): Container {
    // Each corner's place, its pendulum from 0 to 1, and how bright it is
    const corners = new Float32Array(PENDULUM_COUNT * LINES_EACH * 4 * FLOATS_PER_CORNER);
    const cornerBuffer = new Buffer({ data: corners, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    const stride = FLOATS_PER_CORNER * 4;
    const geometry = new Geometry({
        attributes: {
            aPosition: { buffer: cornerBuffer, format: 'float32x2', stride, offset: 0 },
            aLight: { buffer: cornerBuffer, format: 'float32x2', stride, offset: 8 },
        },
        indexBuffer: createRectangleIndices(PENDULUM_COUNT * LINES_EACH),
    });
    const shader = new Shader({ glProgram: GlProgram.from({ vertex: VERTEX, fragment: FRAGMENT, name: 'museum-pendulums' }), resources: {} });
    const lines = new Mesh({ geometry, shader });
    lines.blendMode = 'add';
    const background = new Graphics().rect(0, 0, width, height).fill(0x07070d);
    const pivot = new Graphics().circle(width / 2, height / 2, 3).fill(0xffffff);
    const view = new Container({ children: [background, lines, pivot] });
    const pixelsPerMetre = height * 0.27;
    view.cursor = 'grab';
    const holdTipsUnder = (x: number, y: number): void => model.holdTipsAt((x - width / 2) / pixelsPerMetre, (y - height / 2) / pixelsPerMetre);
    listenToPointer({ target: view, onPressed: holdTipsUnder, onMoved: holdTipsUnder, onReleased: model.release });
    /** Where the next corner goes in `corners`. */
    let at = 0;

    setRefresh(view, () => {
        const { joints, trails, newestInTrail } = model;
        at = 0;
        for (let i = 0; i < PENDULUM_COUNT; i++) {
            const colour = i / (PENDULUM_COUNT - 1);
            const jointX = width / 2 + joints[i * 2] * pixelsPerMetre;
            const jointY = height / 2 + joints[i * 2 + 1] * pixelsPerMetre;
            let place = (i * TRAIL_LENGTH + newestInTrail) * 2;
            let x = width / 2 + trails[place] * pixelsPerMetre;
            let y = height / 2 + trails[place + 1] * pixelsPerMetre;
            addLine(width / 2, height / 2, jointX, jointY, ARM_WIDTH, colour, ARM_LIGHT, ARM_LIGHT);
            addLine(jointX, jointY, x, y, ARM_WIDTH, colour, ARM_LIGHT, ARM_LIGHT);
            let light = 1;
            for (let back = 1; back < TRAIL_LENGTH; back++) {
                place = (i * TRAIL_LENGTH + ((newestInTrail - back + TRAIL_LENGTH) % TRAIL_LENGTH)) * 2;
                const nextX = width / 2 + trails[place] * pixelsPerMetre;
                const nextY = height / 2 + trails[place + 1] * pixelsPerMetre;
                const left = 1 - back / (TRAIL_LENGTH - 1);
                const nextLight = left * left;
                addLine(x, y, nextX, nextY, TRAIL_WIDTH, colour, light * TRAIL_LIGHT, nextLight * TRAIL_LIGHT);
                x = nextX;
                y = nextY;
                light = nextLight;
            }
        }
        cornerBuffer.update();
    });
    view.on('destroyed', () => {
        geometry.destroy(true);
        shader.destroy();
    });
    return view;

    /** Adds a line as a thin rectangle, as bright as `fromLight` at one end and `toLight` at the other. */
    function addLine(fromX: number, fromY: number, toX: number, toY: number, lineWidth: number, colour: number, fromLight: number, toLight: number): void {
        const dx = toX - fromX;
        const dy = toY - fromY;
        const length = Math.sqrt(dx * dx + dy * dy);
        // Half the line's width, across it. A line with no length has no width either
        const scale = length > 0 ? lineWidth / 2 / length : 0;
        const acrossX = -dy * scale;
        const acrossY = dx * scale;
        addCorner(fromX + acrossX, fromY + acrossY, colour, fromLight);
        addCorner(toX + acrossX, toY + acrossY, colour, toLight);
        addCorner(toX - acrossX, toY - acrossY, colour, toLight);
        addCorner(fromX - acrossX, fromY - acrossY, colour, fromLight);
    }

    function addCorner(x: number, y: number, colour: number, light: number): void {
        corners[at] = x;
        corners[at + 1] = y;
        corners[at + 2] = colour;
        corners[at + 3] = light;
        at += FLOATS_PER_CORNER;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Two arms, and the lengths of its trail. */
const LINES_EACH = 2 + TRAIL_LENGTH - 1;
const FLOATS_PER_CORNER = 4;
const ARM_WIDTH = 1.3;
const ARM_LIGHT = 0.16;
const TRAIL_WIDTH = 2;
const TRAIL_LIGHT = 0.6;

/** Returns the indices that draw `count` rectangles, each from four corners in turn. */
function createRectangleIndices(count: number): Uint32Array {
    const indices = new Uint32Array(count * 6);
    for (let i = 0; i < count; i++) {
        const corner = i * 4;
        indices.set([corner, corner + 1, corner + 2, corner, corner + 2, corner + 3], i * 6);
    }
    return indices;
}

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec2 aLight;
out vec2 vLight;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
    vLight = aLight;
    mat3 toClip = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toClip * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vLight;
out vec4 finalColor;
void main() {
    // From orange through pink and violet to blue
    vec3 colour = 0.55 + 0.45 * cos(6.28318 * (vec3(0.02, 0.24, 0.62) + 0.55 * vLight.x));
    finalColor = vec4(colour * vLight.y, 0.0);
}
`;
