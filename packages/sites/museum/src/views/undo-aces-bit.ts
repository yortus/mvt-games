import type { ShaderBit } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/**
 * Shader code that makes an unlit material show its own colours in a view
 * that uses the `aces` tone curve. The curve runs last, on everything the
 * view draws. So this code works out which colour the curve would turn into
 * the one wanted, and draws that. It follows PixiJS 3D's own curve backward:
 * a matrix, a curve that's a ratio of two quadratics, and another matrix. It
 * suits a view with an exposure of 1.
 */
export const UNDO_ACES_BIT: ShaderBit = {
    name: 'museumUndoAces',
    gl: {
        header: `
vec3 undoAces(vec3 wanted) {
    const mat3 inMat = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
    const mat3 outMat = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
    vec3 y = inverse(outMat) * wanted;
    // y = (v (v + 0.0245786) - 0.000090537) / (v (0.983729 v + 0.432951) + 0.238081), solved for v
    vec3 a = 1.0 - 0.983729 * y;
    vec3 b = 0.0245786 - 0.432951 * y;
    vec3 c = -0.000090537 - 0.238081 * y;
    vec3 v = (-b + sqrt(max(b * b - 4.0 * a * c, 0.0))) / (2.0 * a);
    return inverse(inMat) * v * 0.6;
}
`,
        fragment: { material: 'albedo = undoAces(clamp(albedo, 0.0, 1.0));' },
    },
    gpu: {},
};
