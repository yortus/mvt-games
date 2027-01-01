// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/**
 * GLSL for `hash`, which returns a number from 0 to 1 for each cell of a grid.
 * The numbers look random, but they are the same each time. Pass the cell as
 * an `ivec2`, or as a `vec2` that holds whole numbers.
 *
 * It uses only whole numbers, so every GPU works out the same ones. The short
 * formula that many shaders use, `fract(sin(...) * 43758.5453)`, doesn't do
 * that: GPUs round `sin` in their own ways, and the multiplication makes that
 * difference as big as the number itself.
 */
export const HASH_SHADER = `
// Without this, a fragment shader's whole numbers may have only 16 bits
precision highp int;

float hash(ivec2 cell) {
    uvec2 q = uvec2(cell) * uvec2(1597334673u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334673u;
    n ^= n >> 15;
    return float(n * 2147001325u >> 8) / 16777216.0;
}

float hash(vec2 cell) {
    return hash(ivec2(cell));
}
`;
