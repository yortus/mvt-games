/**
 * Unpacks a WOFF or WOFF2 font file into the TrueType or OpenType file that
 * it was made from. fontkit reads packed files itself, but it can't set one
 * to a weight: its variation code reads the file as if it weren't packed.
 */

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Returns the unpacked bytes of a WOFF or WOFF2 file that holds one font. */
export async function unpackFont(bytes: Uint8Array<ArrayBuffer>, format: 'WOFF' | 'WOFF2'): Promise<Uint8Array> {
    if (format === 'WOFF') return unpackWoff(bytes);
    // Only a variable WOFF2 font needs the decoder, so most projects never load it.
    const { default: decompress } = await import('woff2-encoder/decompress');
    return decompress(bytes);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

// The sizes of the files' parts, in bytes. Both files start with a header,
// then a list with an entry for each table, then the tables themselves.
const WOFF_HEADER_SIZE = 44;
const WOFF_ENTRY_SIZE = 20;
const HEADER_SIZE = 12;
const ENTRY_SIZE = 16;

/**
 * Unpacks a WOFF file, whose tables are each compressed on their own. The
 * header's search hints, and the checksum of the whole file, aren't filled
 * in, since fontkit doesn't read them.
 */
async function unpackWoff(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const flavor = view.getUint32(4);
    const tableCount = view.getUint16(12);
    const tables = await Promise.all(Array.from({ length: tableCount }, async (_, i) => {
        const entry = WOFF_HEADER_SIZE + i * WOFF_ENTRY_SIZE;
        const offset = view.getUint32(entry + 4);
        const packedSize = view.getUint32(entry + 8);
        const size = view.getUint32(entry + 12);
        const packed = bytes.subarray(offset, offset + packedSize);
        // A table that compression wouldn't shrink is stored as it is.
        const data = packedSize < size ? await inflate(packed) : packed;
        return { tag: view.getUint32(entry), checksum: view.getUint32(entry + 16), data };
    }));

    const tablesStart = HEADER_SIZE + tableCount * ENTRY_SIZE;
    const unpacked = new Uint8Array(tables.reduce((size, table) => size + padSize(table.data.length), tablesStart));
    const out = new DataView(unpacked.buffer);
    out.setUint32(0, flavor);
    out.setUint16(4, tableCount);
    let position = tablesStart;
    for (const [i, { tag, checksum, data }] of tables.entries()) {
        const entry = HEADER_SIZE + i * ENTRY_SIZE;
        out.setUint32(entry, tag);
        out.setUint32(entry + 4, checksum);
        out.setUint32(entry + 8, position);
        out.setUint32(entry + 12, data.length);
        unpacked.set(data, position);
        position += padSize(data.length);
    }
    return unpacked;
}

/** Decompresses one table, which is in zlib's format. */
async function inflate(packed: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
    const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Returns a table's size with its padding, since each table starts at a multiple of 4 bytes. */
function padSize(size: number): number {
    return Math.ceil(size / 4) * 4;
}
