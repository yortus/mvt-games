// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Chooses the `count` colours that stand in best for all of a picture's. It
 * starts with colours from all over the picture. Then it goes round a few
 * times. Each time, every place in the picture joins the closest colour, and
 * each colour moves to the middle of the places that joined it. The colours
 * come back as red, green and blue, from the darkest to the lightest.
 *
 * Mixing can only make colours that lie between two of the palette's, so
 * colours that will be mixed are moved apart, further when there are fewer.
 */
export function choosePalette(picture: Float32Array, count: number, willBeMixed: boolean): Float32Array {
    const placeCount = picture.length / 3;
    // Every few places are enough, and there are more of them for more colours
    const step = Math.max(1, Math.floor(placeCount / Math.max(1200, 14 * count)));
    const palette = startPalette(picture, count, step);
    const sums = new Float64Array(count * 4);
    for (let round = 0; round < ROUNDS; round++) {
        sums.fill(0);
        for (let place = 0; place < placeCount; place += step) {
            const [red, green, blue] = [picture[place * 3], picture[place * 3 + 1], picture[place * 3 + 2]];
            const closest = findClosest(palette, red, green, blue) * 4;
            sums[closest] += red;
            sums[closest + 1] += green;
            sums[closest + 2] += blue;
            sums[closest + 3]++;
        }
        for (let i = 0; i < count; i++) {
            const joined = sums[i * 4 + 3];
            if (joined > 0) for (let part = 0; part < 3; part++) palette[i * 3 + part] = sums[i * 4 + part] / joined;
        }
    }
    if (willBeMixed) moveApart(palette);
    return sortByLight(palette);
}

/** Returns which of a palette's colours is the closest to one, going by how an eye weighs red, green and blue. */
export function findClosest(palette: Float32Array, red: number, green: number, blue: number): number {
    let closest = 0;
    let least = Infinity;
    for (let i = 0; i < palette.length; i += 3) {
        const r = palette[i] - red;
        const g = palette[i + 1] - green;
        const b = palette[i + 2] - blue;
        const away = 0.35 * r * r + 0.5 * g * g + 0.15 * b * b;
        if (away < least) {
            least = away;
            closest = i / 3;
        }
    }
    return closest;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const ROUNDS = 7;

/** Starts with places evenly spread along the picture's colours, in order from dark to light. */
function startPalette(picture: Float32Array, count: number, step: number): Float32Array {
    const places = Array.from({ length: Math.floor(picture.length / 3 / step) }, (_, i) => i * step)
        .sort((a, b) => findLight(picture, a) - findLight(picture, b) || a - b);
    const palette = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const place = places[Math.floor(((i + 0.5) / count) * places.length)];
        palette.set(picture.subarray(place * 3, place * 3 + 3), i * 3);
    }
    return palette;
}

/** Moves the colours away from the middle of them all. */
function moveApart(palette: Float32Array): void {
    const count = palette.length / 3;
    const reach = 1 + 1 / count ** 0.75;
    for (let part = 0; part < 3; part++) {
        let middle = 0;
        for (let i = 0; i < count; i++) middle += palette[i * 3 + part] / count;
        for (let i = 0; i < count; i++) palette[i * 3 + part] = Math.max(0, Math.min(1, middle + (palette[i * 3 + part] - middle) * reach));
    }
}

function sortByLight(palette: Float32Array): Float32Array {
    const order = Array.from({ length: palette.length / 3 }, (_, i) => i).sort((a, b) => findLight(palette, a) - findLight(palette, b));
    return new Float32Array(order.flatMap((i) => [...palette.subarray(i * 3, i * 3 + 3)]));
}

function findLight(colours: Float32Array, index: number): number {
    return 0.3 * colours[index * 3] + 0.59 * colours[index * 3 + 1] + 0.11 * colours[index * 3 + 2];
}
