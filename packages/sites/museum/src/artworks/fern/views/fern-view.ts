import { Buffer, BufferUsage, Container, Geometry, GlProgram, Graphics, Mesh, Shader, UniformGroup } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { DOT_COUNT, FERN_HEIGHT, type FernModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FernViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag bends a leaf. */
    readonly model: FernModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the fern's dots in green ink on cream paper. The newest dots are red, so you can see where the dot is jumping. A ring marks the tip of a leaf that's held. */
export function FernView({ model, width, height }: FernViewBindings): Container {
    const footX = width * 0.47;
    const footY = height * 0.95;
    const pixelsPerUnit = (height * 0.87) / FERN_HEIGHT;
    const dotBuffer = new Buffer({ data: model.dots, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    // Each dot's place in the order, and the rule it followed, which never change
    const facts = new Float32Array(DOT_COUNT * 2);
    for (let i = 0; i < DOT_COUNT; i++) {
        facts[i * 2] = i;
        facts[i * 2 + 1] = model.rules[i];
    }
    const uniforms = new UniformGroup({
        uLandedCount: { value: 0, type: 'f32' },
        uFoot: { value: new Float32Array([footX, footY]), type: 'vec2<f32>' },
        uPixelsPerUnit: { value: pixelsPerUnit, type: 'f32' },
    });
    const geometry = new Geometry({
        attributes: {
            aPosition: { buffer: dotBuffer, format: 'float32x2' },
            aFacts: { buffer: facts, format: 'float32x2' },
        },
        // One for each dot, in order, so that drawing only the first of them leaves out the dots that haven't landed
        indexBuffer: Uint32Array.from({ length: DOT_COUNT }, (_, i) => i),
        topology: 'point-list',
    });
    const shader = new Shader({ glProgram: GlProgram.from({ vertex: VERTEX, fragment: FRAGMENT, name: 'museum-fern' }), resources: { fern: uniforms } });
    const ink = new Mesh({ geometry, shader });
    const paper = new Graphics().rect(0, 0, width, height).fill(0xf3eddd);
    const ring = new Graphics().circle(0, 0, 9).stroke({ color: 0xc4472e, width: 2.5 });
    const view = new Container({ children: [paper, ink, ring] });
    view.cursor = 'grab';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.holdLeafNear((x - footX) / pixelsPerUnit, (footY - y) / pixelsPerUnit),
        onMoved: (x, y) => model.moveLeafTo((x - footX) / pixelsPerUnit, (footY - y) / pixelsPerUnit),
        onReleased: model.releaseLeaf,
    });
    let drawnVersion = -1;

    setRefresh(view, () => {
        ring.visible = model.isLeafHeld;
        ring.position.set(footX + model.heldX * pixelsPerUnit, footY - model.heldY * pixelsPerUnit);
        if (model.version === drawnVersion) return;
        drawnVersion = model.version;
        dotBuffer.update();
        geometry.indexCount = model.landedCount;
        uniforms.uniforms.uLandedCount = model.landedCount;
        uniforms.update();
    });
    view.on('destroyed', () => {
        geometry.destroy(true);
        shader.destroy();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec2 aFacts;
out vec4 vInk;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform float uLandedCount;
uniform vec2 uFoot;
uniform float uPixelsPerUnit;
void main() {
    vec2 place = uFoot + vec2(aPosition.x, -aPosition.y) * uPixelsPerUnit;
    mat3 toClip = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toClip * vec3(place, 1.0)).xy, 0.0, 1.0);
    // Young green at the tip and old green at the foot, with each dot a little different, and brown for the foot of the stem
    float each = fract(sin(aFacts.x * 12.9898) * 43758.5453);
    vec3 green = mix(vec3(0.07, 0.24, 0.16), vec3(0.36, 0.52, 0.16), clamp(aPosition.y * 0.1, 0.0, 1.0));
    green = mix(green, aFacts.y > 2.5 ? vec3(0.05, 0.35, 0.30) : vec3(0.42, 0.50, 0.10), 0.35 * each);
    vec3 colour = aFacts.y < 0.5 ? vec3(0.36, 0.25, 0.12) : green;
    // The last few dots to land, from newest to oldest
    float freshness = 1.0 - clamp((uLandedCount - 1.0 - aFacts.x) / 24.0, 0.0, 1.0);
    bool isGrown = uLandedCount > ${DOT_COUNT - 1}.0;
    vInk = vec4(isGrown ? colour : mix(colour, vec3(0.86, 0.22, 0.10), step(0.01, freshness)), 1.0);
    // A lone dot would be lost on the page, so the first ones are bigger
    float early = 1.0 - smoothstep(0.0, 4000.0, uLandedCount);
    gl_PointSize = 1.6 + 3.0 * early + (isGrown ? 0.0 : 6.0 * freshness);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec4 vInk;
out vec4 finalColor;
void main() {
    finalColor = vInk;
}
`;
