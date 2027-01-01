/**
 * Reads and writes reference images as PNG files. Each file carries the
 * hash of its pixels in a text chunk right after the PNG header. A reference
 * also carries the shader compiler and the browser that drew it, in text
 * chunks of their own (see `src/shared/shader-compiler.ts` and
 * `src/node/supported-browsers.ts`). So a test run can read them all from the
 * first couple of hundred bytes of the file, without decoding the image.
 */

import { createHash } from 'node:crypto';
import { closeSync, openSync, readSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { PNG } from 'pngjs';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The pixels of an image, actual or reference, as RGBA with 8 bits for each channel, in rows from the top. */
export interface RgbaImage {
    readonly width: number;
    readonly height: number;
    readonly pixels: Uint8Array;
}

/** What drew an image, which its reference records. */
export interface DrawnBy {
    /** SwiftShader's shader compiler, such as `subzero`. */
    readonly shaderCompiler: string;
    /** Chrome's version, such as `158.0.8127.18`. */
    readonly browser: string;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the hash an image is known by. It holds the image's size and
 * the first 32 hex digits of the SHA-256 hash of its pixels. The test page
 * computes the same hash, in `src/browser/judge.ts`.
 */
export function hashImage(image: RgbaImage): string {
    return `${image.width}x${image.height}:${createHash('sha256').update(image.pixels).digest('hex').slice(0, 32)}`;
}

/** Returns an image that the page sent, whose pixels it encoded in base64. */
export function decodeSentImage(image: { readonly width: number; readonly height: number; readonly pixels: string }): RgbaImage {
    // Buffer.from may return a part of a shared buffer, at any offset.
    return { width: image.width, height: image.height, pixels: new Uint8Array(Buffer.from(image.pixels, 'base64')) };
}

/**
 * Returns the PNG file for an image, with the image's hash in a `tEXt`
 * chunk after the header. The encoding is lossless, and as small as a
 * simple encoder can make it. It takes one of these forms:
 *
 * - An image of 256 colours or fewer, as flat art and pixel art usually
 *   are, gets a palette with 1, 2, 4 or 8 bits for each pixel.
 * - Otherwise, an opaque image is stored as RGB, and any other image as
 *   RGBA. Every image here is opaque. Each row uses whichever of PNG's
 *   five filters suits it best.
 *
 * A reference passes `drawnBy`, whose parts go in text chunks of their own.
 * An actual image or a diff, written for people to look at, leaves it out.
 *
 * The same pixels always give the same bytes with the same version of Node.
 */
export function encodePng(image: RgbaImage, options: { readonly drawnBy?: DrawnBy } = {}): Uint8Array {
    const { width, height } = image;
    const texts = [encodeText(HASH_KEYWORD, hashImage(image))];
    if (options.drawnBy !== undefined) texts.push(encodeText(SHADER_COMPILER_KEYWORD, options.drawnBy.shaderCompiler), encodeText(BROWSER_KEYWORD, options.drawnBy.browser));
    const indexed = toIndexed(image);
    const extra: Uint8Array[] = [];
    let colourType: number;
    let bitDepth: number;
    let rows: Uint8Array;
    if (indexed !== undefined) {
        colourType = 3;
        bitDepth = indexed.bitDepth;
        extra.push(encodeChunk('PLTE', indexed.palette));
        if (indexed.alphas !== undefined) extra.push(encodeChunk('tRNS', indexed.alphas));
        // Palette rows are left unfiltered, as the PNG specification advises.
        rows = prefixEmptyFilters(indexed.rows, Math.ceil((width * bitDepth) / 8), height);
    }
    else {
        const isOpaque = isAllOpaque(image.pixels);
        colourType = isOpaque ? 2 : 6;
        bitDepth = 8;
        const channels = isOpaque ? 3 : 4;
        rows = filterAdaptively(isOpaque ? dropAlpha(image.pixels) : image.pixels, width * channels, height, channels);
    }
    return joinPng({ width, height, bitDepth, colourType, chunks: [...texts, ...extra], data: deflateSync(rows, { level: 9 }) });
}

/**
 * Returns the PNG file for an image that is only looked at, and not committed,
 * such as a sheet. It's about a third larger than `encodePng` makes it, but
 * takes a small part of the time, which adds up for large images.
 */
export function encodePngQuickly(image: RgbaImage): Uint8Array {
    const rows = prefixEmptyFilters(image.pixels, image.width * 4, image.height);
    return joinPng({ width: image.width, height: image.height, bitDepth: 8, colourType: 6, chunks: [], data: deflateSync(rows, { level: 3 }) });
}

/** Decodes any PNG file and returns its pixels. */
export function decodePng(bytes: Uint8Array): RgbaImage {
    const png = PNG.sync.read(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    return { width: png.width, height: png.height, pixels: new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.byteLength) };
}

/**
 * Returns whether a file's bytes are a Git LFS pointer: a short text file
 * that a checkout without Git LFS leaves in place of the file it stores.
 */
export function isLfsPointer(bytes: Uint8Array): boolean {
    return new TextDecoder().decode(bytes.subarray(0, LFS_SPEC.length)) === LFS_SPEC;
}

/**
 * Returns the hash that a reference file carries, read from the file's
 * first bytes. Returns undefined if the file carries no hash, as with a PNG
 * that `encodePng` did not write.
 */
export function readPngHash(path: string): string | undefined {
    return readTextChunks(path).get(HASH_KEYWORD);
}

/**
 * Returns the shader compiler that a reference file records, read from the
 * file's first bytes. Returns undefined if the file doesn't record one, as with a
 * reference written before v-snap recorded shader compilers.
 */
export function readPngShaderCompiler(path: string): string | undefined {
    return readTextChunks(path).get(SHADER_COMPILER_KEYWORD);
}

/**
 * Returns the version of the browser that a reference file records, read
 * from the file's first bytes. Returns undefined if the file doesn't record
 * one, as with a reference written before v-snap recorded browsers.
 */
export function readPngBrowser(path: string): string | undefined {
    return readTextChunks(path).get(BROWSER_KEYWORD);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
const HASH_KEYWORD = 'vsnap';
const SHADER_COMPILER_KEYWORD = 'vsnap-shader-compiler';
const BROWSER_KEYWORD = 'vsnap-browser';

/**
 * Returns the text chunks right after a PNG file's header, by keyword. Only
 * the file's first bytes are read, since `encodePng` puts its text chunks
 * there. The file starts with the signature (8 bytes) and the IHDR chunk (25
 * bytes). Each text chunk holds its length, its type, the keyword, a NUL
 * byte, the text and a checksum.
 */
function readTextChunks(path: string): Map<string, string> {
    const head = new Uint8Array(256);
    const file = openSync(path, 'r');
    let read: number;
    try {
        read = readSync(file, head, 0, head.length, 0);
    }
    finally {
        closeSync(file);
    }
    const view = new DataView(head.buffer);
    const texts = new Map<string, string>();
    let at = 33;
    while (at + 8 <= read) {
        const length = view.getUint32(at);
        const type = String.fromCharCode(...head.subarray(at + 4, at + 8));
        if (type !== 'tEXt' || at + 8 + length > read) break;
        const [keyword, value] = new TextDecoder().decode(head.subarray(at + 8, at + 8 + length)).split('\0');
        texts.set(keyword, value);
        at += 12 + length;
    }
    return texts;
}

/** How every Git LFS pointer file starts. */
const LFS_SPEC = 'version https://git-lfs.github.com/spec/';

interface Indexed {
    readonly bitDepth: number;
    /** RGB triples, in the order the colours first appear. */
    readonly palette: Uint8Array;
    /** Each colour's alpha, or undefined if every colour is opaque. */
    readonly alphas: Uint8Array | undefined;
    /** Each row's indices, packed at the bit depth, unfiltered. */
    readonly rows: Uint8Array;
}

/** Returns the image as palette indices, or undefined if it has more than 256 colours. */
function toIndexed(image: RgbaImage): Indexed | undefined {
    const { width, height, pixels } = image;
    const words = new Uint32Array(pixels.buffer.slice(pixels.byteOffset, pixels.byteOffset + pixels.byteLength));
    const indexOf = new Map<number, number>();
    const colours: number[] = [];
    const indices = new Uint8Array(words.length);
    for (let i = 0; i < words.length; i++) {
        let index = indexOf.get(words[i]);
        if (index === undefined) {
            if (colours.length === 256) return undefined;
            index = colours.length;
            indexOf.set(words[i], index);
            colours.push(i);
        }
        indices[i] = index;
    }
    const bitDepth = colours.length <= 2 ? 1 : colours.length <= 4 ? 2 : colours.length <= 16 ? 4 : 8;
    const palette = new Uint8Array(colours.length * 3);
    const alphas = new Uint8Array(colours.length);
    let hasAlpha = false;
    for (let c = 0; c < colours.length; c++) {
        const at = colours[c] * 4;
        palette.set(pixels.subarray(at, at + 3), c * 3);
        alphas[c] = pixels[at + 3];
        if (alphas[c] !== 255) hasAlpha = true;
    }
    const rowBytes = Math.ceil((width * bitDepth) / 8);
    const rows = new Uint8Array(rowBytes * height);
    const perByte = 8 / bitDepth;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const shift = 8 - bitDepth * ((x % perByte) + 1);
            rows[y * rowBytes + Math.floor(x / perByte)] |= indices[y * width + x] << shift;
        }
    }
    return { bitDepth, palette, alphas: hasAlpha ? alphas : undefined, rows };
}

/** Returns a PNG file from its parts: what its header says, the chunks between its header and its pixels, and its pixels, compressed. */
function joinPng(parts: { readonly width: number; readonly height: number; readonly bitDepth: number; readonly colourType: number; readonly chunks: readonly Uint8Array[]; readonly data: Uint8Array }): Uint8Array {
    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, parts.width);
    view.setUint32(4, parts.height);
    header[8] = parts.bitDepth;
    header[9] = parts.colourType;
    // The compression, filter method and interlace bytes stay 0.
    return concat([SIGNATURE, encodeChunk('IHDR', header), ...parts.chunks, encodeChunk('IDAT', parts.data), encodeChunk('IEND', new Uint8Array(0))]);
}

function isAllOpaque(pixels: Uint8Array): boolean {
    for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] !== 255) return false;
    }
    return true;
}

function dropAlpha(pixels: Uint8Array): Uint8Array {
    const rgb = new Uint8Array((pixels.length / 4) * 3);
    for (let i = 0, j = 0; i < pixels.length; i += 4, j += 3) {
        rgb[j] = pixels[i];
        rgb[j + 1] = pixels[i + 1];
        rgb[j + 2] = pixels[i + 2];
    }
    return rgb;
}

/** Returns the rows, each with filter byte 0 (no filter) in front. */
function prefixEmptyFilters(data: Uint8Array, rowBytes: number, height: number): Uint8Array {
    const out = new Uint8Array((rowBytes + 1) * height);
    for (let y = 0; y < height; y++) out.set(data.subarray(y * rowBytes, (y + 1) * rowBytes), y * (rowBytes + 1) + 1);
    return out;
}

/**
 * Returns the rows, each filtered with the filter (none, sub, up, average
 * or Paeth) whose output has the smallest sum of absolute values. This is
 * the usual heuristic for which filter compresses best.
 */
function filterAdaptively(data: Uint8Array, rowBytes: number, height: number, bpp: number): Uint8Array {
    const out = new Uint8Array((rowBytes + 1) * height);
    const candidate = new Uint8Array(rowBytes);
    const best = new Uint8Array(rowBytes);
    for (let y = 0; y < height; y++) {
        const row = data.subarray(y * rowBytes, (y + 1) * rowBytes);
        const above = y === 0 ? undefined : data.subarray((y - 1) * rowBytes, y * rowBytes);
        let bestFilter = 0;
        let bestScore = Infinity;
        for (let filter = 0; filter < 5; filter++) {
            let score = 0;
            for (let x = 0; x < rowBytes; x++) {
                const a = x >= bpp ? row[x - bpp] : 0;
                const b = above === undefined ? 0 : above[x];
                const c = x >= bpp && above !== undefined ? above[x - bpp] : 0;
                const predictor = filter === 0 ? 0 : filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : predictPaeth(a, b, c);
                const value = (row[x] - predictor) & 0xff;
                candidate[x] = value;
                score += value < 128 ? value : 256 - value;
            }
            if (score < bestScore) {
                bestScore = score;
                bestFilter = filter;
                best.set(candidate);
            }
        }
        const at = y * (rowBytes + 1);
        out[at] = bestFilter;
        out.set(best, at + 1);
    }
    return out;
}

function predictPaeth(a: number, b: number, c: number): number {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** Returns a `tEXt` chunk, which holds a keyword and its text. */
function encodeText(keyword: string, text: string): Uint8Array {
    return encodeChunk('tEXt', new TextEncoder().encode(`${keyword}\0${text}`));
}

function encodeChunk(type: string, data: Uint8Array): Uint8Array {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    view.setUint32(8 + data.length, computeCrc32(out.subarray(4, 8 + data.length)));
    return out;
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
    const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
    let at = 0;
    for (const p of parts) {
        out.set(p, at);
        at += p.length;
    }
    return out;
}

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    return table;
})();

function computeCrc32(data: Uint8Array): number {
    let c = 0xffffffff;
    for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}
