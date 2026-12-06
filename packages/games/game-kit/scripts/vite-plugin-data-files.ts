/**
 * Vite plugin that lets a dev-only editor page save data in its package's own
 * source, such as a game's robot shapes or its notes, so the files stay the
 * truth and the game hot-reloads as you save. It runs only on the dev
 * server, and it writes only what the Vite config lists, by name.
 *
 * - A data file: a page posts the file's whole new text to
 *   `<base>__data/<name>`, and the plugin writes it if it's JSON.
 * - A data folder: a page posts a file's contents to
 *   `<base>__data/<name>/<file>`, or deletes it there. The file's name is
 *   plain (lower-case letters, digits, dots and hyphens, no folders) and
 *   ends `.md`, `.json` or `.png`. JSON must parse, and a PNG must be one.
 */

import { mkdir, unlink, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

/** What a package lets its editor pages save: files and folders, each by name, as paths from its Vite root. */
export interface DataFilesOptions {
    readonly files?: Readonly<Record<string, string>>;
    readonly folders?: Readonly<Record<string, string>>;
}

/** Serves `POST <base>__data/<name>` for each data file, and `POST` and `DELETE <base>__data/<name>/<file>` for each data folder. Nothing else can be written. */
export function dataFilesPlugin(options: DataFilesOptions): Plugin {
    const files = options.files ?? {};
    const folders = options.folders ?? {};
    let root = '';

    return {
        name: 'data-files',
        apply: 'serve',
        configResolved(config) {
            root = config.root;
        },
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const target = targetOf(req.url ?? '');
                if (target === undefined) return next();
                const path = findPath(target);
                if (path === undefined) return finish(res, 404, 'not a data file this package lets you save');
                if (req.method === 'DELETE' && target.file !== undefined) {
                    unlink(path).then(() => finish(res, 204), (error: unknown) => finish(res, 400, messageOf(error)));
                    return;
                }
                if (req.method !== 'POST') return finish(res, 405);
                readBody(req)
                    .then(async (body) => {
                        // Checked, so a broken save can't break the game or the tool that reads it
                        checkContent(target.file ?? path, body);
                        // A folder git doesn't keep, because it's empty, is made as its first file is saved
                        await mkdir(dirname(path), { recursive: true });
                        await writeFile(path, body);
                        finish(res, 204);
                    })
                    .catch((error: unknown) => finish(res, 400, messageOf(error)));
            });
        },
    };

    /** Where `target` is on disk, or undefined if the package doesn't let it be saved. */
    function findPath(target: Target): string | undefined {
        if (target.file === undefined) {
            const file = files[target.name];
            return file === undefined ? undefined : resolve(root, file);
        }
        const folder = folders[target.name];
        if (folder === undefined || !SAFE_FILE.test(target.file)) return undefined;
        return resolve(root, folder, target.file);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A request's data file or folder, by name, and the file in a folder. */
interface Target {
    readonly name: string;
    readonly file: string | undefined;
}

const PREFIX = '/__data/';
/** A file a data folder may hold: no folders, no leading dot, one of three kinds. */
const SAFE_FILE = /^[a-z0-9][a-z0-9.-]*\.(md|json|png)$/;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];
/** The most a page may send, in bytes, far more than any data file needs. */
const MAX_BODY = 8_000_000;

/** The data file or folder in a request's URL, or undefined if it isn't one for this plugin. The Vite base may come first. */
function targetOf(url: string): Target | undefined {
    const path = url.split('?')[0];
    const at = path.lastIndexOf(PREFIX);
    if (at < 0) return undefined;
    const [name, file, ...rest] = path.slice(at + PREFIX.length).split('/').map(decodeURIComponent);
    if (rest.length > 0 || name === '') return undefined;
    return { name, file };
}

/** Throws if `body` isn't what a file named `name` should hold. */
function checkContent(name: string, body: Buffer): void {
    if (name.endsWith('.json')) JSON.parse(body.toString('utf8'));
    if (name.endsWith('.png') && !PNG_SIGNATURE.every((byte, i) => body[i] === byte)) throw new Error('not a PNG');
}

/** The request's body, refusing one that's too big. */
function readBody(req: IncomingMessage): Promise<Buffer> {
    return new Promise((resolveBody, reject) => {
        const chunks: Buffer[] = [];
        let size = 0;
        req.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > MAX_BODY) reject(new Error('too big'));
            else chunks.push(chunk);
        });
        req.on('end', () => resolveBody(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

function finish(res: ServerResponse, status: number, message = ''): void {
    res.statusCode = status;
    res.end(message);
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'could not save';
}
