import { UniformGroup } from 'pixi.js';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The numbers that a shader reads, its uniforms. Set them by name, and `apply` sends them all to the GPU. */
export interface ShaderNumbers {
    readonly setNumber: (name: string, value: number) => void;
    readonly setPair: (name: string, x: number, y: number) => void;
    readonly setTriple: (name: string, values: readonly [number, number, number]) => void;
    /** Copies in a whole list of triples, one after another. */
    readonly setTripleList: (name: string, values: Float32Array) => void;
    readonly apply: () => void;
}

/** What the shader itself is made with. */
export interface ShaderNumbersSource extends ShaderNumbers {
    readonly uniforms: UniformGroup;
    /** The GLSL that declares every one of them. */
    readonly declarations: string;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** The names of the uniforms, by how many numbers each one holds. */
export interface ShaderNumbersOptions {
    readonly numbers?: readonly string[];
    readonly pairs?: readonly string[];
    readonly triples?: readonly string[];
    /** Lists of triples, with how many each list holds. */
    readonly tripleLists?: Readonly<Record<string, number>>;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createShaderNumbers({ numbers = [], pairs = [], triples = [], tripleLists = {} }: ShaderNumbersOptions): ShaderNumbersSource {
    const lists = Object.entries(tripleLists);
    const uniforms = new UniformGroup(Object.fromEntries([
        ...numbers.map((each) => [each, { value: 0, type: 'f32' }]),
        ...pairs.map((each) => [each, { value: new Float32Array(2), type: 'vec2<f32>' }]),
        ...triples.map((each) => [each, { value: new Float32Array(3), type: 'vec3<f32>' }]),
        ...lists.map(([each, size]) => [each, { value: new Float32Array(3 * size), type: 'vec3<f32>', size }]),
    ]));
    const values = uniforms.uniforms as Record<string, number | Float32Array>;
    return {
        uniforms,
        declarations: [
            ...numbers.map((each) => `uniform float ${each};`),
            ...pairs.map((each) => `uniform vec2 ${each};`),
            ...triples.map((each) => `uniform vec3 ${each};`),
            ...lists.map(([each, size]) => `uniform vec3 ${each}[${size}];`),
            '',
        ].join('\n'),
        setNumber(uniform, value) {
            values[uniform] = value;
        },
        setPair(uniform, x, y) {
            const pair = values[uniform] as Float32Array;
            pair[0] = x;
            pair[1] = y;
        },
        setTriple(uniform, triple) {
            (values[uniform] as Float32Array).set(triple);
        },
        setTripleList(uniform, list) {
            (values[uniform] as Float32Array).set(list);
        },
        apply: () => uniforms.update(),
    };
}
