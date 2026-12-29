// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/**
 * GLSL for numbers that look random, but are the same each time. `hash` returns
 * one from 0 to 1 for each cell of a grid. `noise` blends from each cell to
 * the next. `layers` adds up four layers of it, each finer than the last, and
 * is a little under 0.5 on average.
 */
export const NOISE_SHADER = `
float hash(ivec2 cell) {
    uvec2 q = uvec2(cell) * uvec2(1597334673u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334673u;
    n ^= n >> 15;
    return float(n * 2147001325u >> 8) / 16777216.0;
}

float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = at - cell;
    part = part * part * (3.0 - 2.0 * part);
    ivec2 c = ivec2(cell);
    return mix(mix(hash(c), hash(c + ivec2(1, 0)), part.x), mix(hash(c + ivec2(0, 1)), hash(c + ivec2(1, 1)), part.x), part.y);
}

float layers(vec2 at) {
    float sum = 0.5 * noise(at);
    at = mat2(1.6, 1.2, -1.2, 1.6) * at;
    sum += 0.25 * noise(at);
    at = mat2(1.6, 1.2, -1.2, 1.6) * at;
    sum += 0.125 * noise(at);
    at = mat2(1.6, 1.2, -1.2, 1.6) * at;
    return sum + 0.0625 * noise(at);
}
`;
