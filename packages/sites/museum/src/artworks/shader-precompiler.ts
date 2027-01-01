import { type Container, type GlProgram, Mesh } from 'pixi.js';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Compiles artworks' shaders in the background, before anything draws with
 * them. A shader that's compiled as it's first drawn can hold up that frame
 * for a tenth of a second, which the visitor feels as a stumble in their
 * walk. Browsers keep what they compile, so when Pixi compiles the same
 * shader afterwards, it's ready at once.
 */
export interface ShaderPrecompiler {
    /** Starts to compile the shaders that a view draws with. Returns a function that checks whether they're ready. */
    readonly precompile: (view: Container) => () => boolean;
    /** The same, for shaders that you have already, such as a 3D scene's. */
    readonly precompilePrograms: (programs: Iterable<GlProgram>) => () => boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createShaderPrecompiler(): ShaderPrecompiler {
    // A context of its own, so it never touches the one that draws the museum
    const gl = document.createElement('canvas').getContext('webgl2') ?? undefined;
    const parallelCompile = gl?.getExtension('KHR_parallel_shader_compile') ?? undefined;
    const started = new Set<GlProgram>();

    return {
        precompile: (view) => precompilePrograms(findPrograms(view)),
        precompilePrograms,
    };

    function precompilePrograms(programs: Iterable<GlProgram>): () => boolean {
        // Without the extension, waiting for a shader would hold up a frame just as drawing with it does
        if (gl === undefined || parallelCompile === undefined) return () => true;
        const compiling: WebGLProgram[] = [];
        for (const program of programs) {
            if (started.has(program)) continue;
            started.add(program);
            compiling.push(startCompiling(gl, program));
        }
        gl.flush();
        return () => {
            while (compiling.length > 0) {
                const last = compiling[compiling.length - 1];
                // `false` means that it's still compiling. A lost context answers `null`, and then there's nothing to wait for
                if (gl.getProgramParameter(last, parallelCompile.COMPLETION_STATUS_KHR) === false) return false;
                gl.deleteProgram(last);
                compiling.pop();
            }
            return true;
        };
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function findPrograms(view: Container): Set<GlProgram> {
    const programs = new Set<GlProgram>();
    addPrograms(view);
    return programs;

    function addPrograms(node: Container): void {
        const program = node instanceof Mesh ? node.shader?.glProgram : undefined;
        if (program !== undefined) programs.add(program);
        for (const child of node.children) addPrograms(child);
    }
}

/** Starts to compile and link a program, and doesn't wait for it. */
function startCompiling(gl: WebGL2RenderingContext, { vertex = '', fragment = '' }: GlProgram): WebGLProgram {
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = gl.createShader(kind);
        // It's `null` only if the context is lost
        if (shader === null) continue;
        gl.shaderSource(shader, text);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        // The program keeps the shader until it's deleted itself
        gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    return program;
}
