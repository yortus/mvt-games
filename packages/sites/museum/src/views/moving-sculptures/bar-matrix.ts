// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Writes the matrix that stretches a shape one unit tall from one point to
 * another, as a bar `thickness` times as thick as the shape. It writes to
 * `data`, from `at` on, as a batch keeps its matrices.
 */
export function writeBarMatrix(
    data: Float32Array, at: number, thickness: number,
    fromX: number, fromY: number, fromZ: number, toX: number, toY: number, toZ: number,
): void {
    const alongX = toX - fromX;
    const alongY = toY - fromY;
    const alongZ = toZ - fromZ;
    const length = Math.hypot(alongX, alongY, alongZ) || 1;
    // Two directions square to the bar. The first is level, or due east for a bar that's upright
    const level = Math.hypot(alongX, alongZ);
    const sideX = level < 1e-6 ? 1 : -alongZ / level;
    const sideZ = level < 1e-6 ? 0 : alongX / level;
    const frontX = -(alongY * sideZ) / length;
    const frontY = (alongX * sideZ - alongZ * sideX) / length;
    const frontZ = (alongY * sideX) / length;
    data[at] = sideX * thickness;
    data[at + 1] = 0;
    data[at + 2] = sideZ * thickness;
    data[at + 3] = 0;
    data[at + 4] = alongX;
    data[at + 5] = alongY;
    data[at + 6] = alongZ;
    data[at + 7] = 0;
    data[at + 8] = frontX * thickness;
    data[at + 9] = frontY * thickness;
    data[at + 10] = frontZ * thickness;
    data[at + 11] = 0;
    data[at + 12] = (fromX + toX) / 2;
    data[at + 13] = (fromY + toY) / 2;
    data[at + 14] = (fromZ + toZ) / 2;
    data[at + 15] = 1;
}

/** Writes the matrix that puts a shape somewhere, at `scale` times its own size. */
export function writePlaceMatrix(data: Float32Array, at: number, scale: number, x: number, y: number, z: number): void {
    data.fill(0, at, at + 16);
    data[at] = scale;
    data[at + 5] = scale;
    data[at + 10] = scale;
    data[at + 12] = x;
    data[at + 13] = y;
    data[at + 14] = z;
    data[at + 15] = 1;
}
