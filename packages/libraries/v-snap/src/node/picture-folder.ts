/**
 * `.vsnap/`, the folder in a project's root where the `v-snap draw` command
 * writes. It's also where the docs suggest that throwaway files go. Each file
 * that was drawn has a folder in `.vsnap/images/`:
 *
 * ```
 * images/lever/
 * ├── sheet.png           The sheets of the latest draw
 * ├── pulled.png          Each picture, as it was last drawn
 * ├── the-pull_64-ms.png  Each frame of a filmstrip, called 'the pull'
 * ├── last/pulled.png     Each picture, before the latest draw that changed any
 * └── kept/<set>/         The pictures that a draw with `--keep <set>` kept
 * ```
 *
 * `last/` changes as a whole. Once a draw changes a picture that was there
 * before, `last/` becomes a copy of all of them as they were. So a draw that
 * changes nothing, such as one to zoom in, leaves it alone. And a picture that
 * the latest change didn't reach is the same in `last/`, however it changed
 * before that.
 *
 * The `v-snap upgrade-browser` command writes its sheets in `.vsnap/upgrade/`.
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { toFileStem } from './layout.ts';
import { decodePng, encodePng, hashImage, readPngHash, type RgbaImage } from './png.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The folder that holds one drawn file's images. */
export interface PictureFolder {
    /** The folder's absolute path. */
    readonly dir: string;
    /**
     * Saves the pictures of a draw, by the names of their files, and moves
     * the ones before them to `last/` if any of them changed. It deletes the
     * earlier sheets, any picture whose test is no longer in the file, and any
     * frame that its filmstrip no longer draws. The pictures of a test that
     * wasn't drawn this time stay as they were. Returns whether any picture
     * changed.
     */
    readonly savePictures: (pictures: ReadonlyMap<string, RgbaImage>, options: {
        /** The image names of all the file's tests, or undefined if they aren't known, since the file didn't load in full. */
        readonly names: readonly string[] | undefined;
    }) => boolean;
    /** Returns the path of a picture, by the name of its file. */
    readonly findPicture: (name: string) => string;
    /** Saves a sheet, by its position, and returns its path. */
    readonly saveSheet: (index: number, image: RgbaImage) => string;
    /** Returns a picture as it was in `last`, or in a kept set, or undefined if it isn't there. */
    readonly readFromSet: (set: string, name: string) => RgbaImage | undefined;
    /** Keeps some pictures, as they are now, in a set. By default, they replace the whole set. */
    readonly keepSet: (set: string, names: readonly string[], options: { readonly isPartial: boolean }) => void;
    /** Returns the names of the kept sets. */
    readonly listKeptSets: () => string[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The set of the pictures before the latest draw that changed any. It's always there to compare with. */
export const LAST_SET = 'last';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Returns the folder for a file's images. It's created as the first image is saved. */
export function createPictureFolder(options: { readonly root: string; readonly file: string }): PictureFolder {
    const dir = join(options.root, FOLDER, 'images', toFolderName(relative(options.root, options.file).replaceAll('\\', '/')));
    const lastDir = join(dir, LAST_SET);
    const keptDir = join(dir, 'kept');
    return {
        dir,
        savePictures(pictures, { names }) {
            const fresh = [...pictures].filter(([name, image]) => !existsSync(join(dir, toPictureFile(name))) || readPngHash(join(dir, toPictureFile(name))) !== hashImage(image));
            const hasChanged = fresh.some(([name]) => existsSync(join(dir, toPictureFile(name))));
            if (hasChanged) {
                rmSync(lastDir, { recursive: true, force: true });
                copyPictures(listImages(dir).filter((file) => !SHEET_FILE.test(file)), lastDir);
            }
            // The rest are the same as their files, so writing them would only take time.
            for (const [name, image] of fresh) save(toPictureFile(name), image);
            // The file system may ignore case, so the names are compared without it.
            const drawn = new Set([...pictures.keys()].map((name) => toPictureFile(name).toLowerCase()));
            const drawnTests = new Set([...drawn].map(toTestName));
            const tests = names === undefined ? undefined : new Set(names.map((name) => name.toLowerCase()));
            for (const file of listImages(dir)) {
                const key = file.toLowerCase();
                const test = toTestName(key);
                const isStale = drawnTests.has(test) ? !drawn.has(key) : tests?.has(test) === false;
                if (SHEET_FILE.test(file) || isStale) rmSync(join(dir, file));
            }
            return hasChanged;
        },
        findPicture: (name) => join(dir, toPictureFile(name)),
        saveSheet: (index, image) => save(index === 0 ? 'sheet.png' : `sheet-${index + 1}.png`, image),
        readFromSet(set, name) {
            const file = join(set === LAST_SET ? lastDir : join(keptDir, set), toPictureFile(name));
            return existsSync(file) ? decodePng(readFileSync(file)) : undefined;
        },
        keepSet(set, names, { isPartial }) {
            const setDir = join(keptDir, set);
            if (!isPartial) rmSync(setDir, { recursive: true, force: true });
            copyPictures(names.map(toPictureFile), setDir);
        },
        listKeptSets: () => existsSync(keptDir) ? readdirSync(keptDir) : [],
    };

    function save(name: string, image: RgbaImage): string {
        createOwnFolder(options.root);
        mkdirSync(dir, { recursive: true });
        const path = join(dir, name);
        writeFileSync(path, encodePng(image));
        return path;
    }

    /** Copies pictures of the folder to one inside it. */
    function copyPictures(files: readonly string[], to: string): void {
        mkdirSync(to, { recursive: true });
        for (const file of files) copyFileSync(join(dir, file), join(to, file));
    }
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Creates `.vsnap/` in a root, with a `.gitignore` so that git ignores all of it, and returns its path. */
export function createOwnFolder(root: string): string {
    const own = join(root, FOLDER);
    mkdirSync(own, { recursive: true });
    const ignore = join(own, '.gitignore');
    if (!existsSync(ignore)) writeFileSync(ignore, '*\n');
    return own;
}

/**
 * Returns the name of the folder for a file's images, from its path relative
 * to the root: `lever` for `.vsnap/lever.tsx`. A file elsewhere keeps its
 * folders, such as `src/hud/visual-tests/hud-view`, since two folders may
 * each have a file of one name.
 */
export function toFolderName(file: string): string {
    const path = file.startsWith(`${FOLDER}/`) ? file.slice(FOLDER.length + 1) : file;
    return posix.join(posix.dirname(path), toFileStem(posix.basename(path)));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FOLDER = '.vsnap';

/** Matches the file names of sheets. A picture whose name would match gets another. */
const SHEET_FILE = /^sheet(-\d+)?\.png$/i;

/** Returns the file name of a picture. An image name never has an underscore, so the name that replaces a sheet's is free. */
function toPictureFile(name: string): string {
    const file = `${name}.png`;
    return SHEET_FILE.test(file) ? `${name}_.png` : file;
}

/** Returns the image name of the test that a picture's file belongs to. An underscore starts what a frame adds to it. */
function toTestName(file: string): string {
    return file.replace(/\.png$/, '').split('_')[0];
}

/** Returns the names of the images in a folder, but not of those in the folders inside it. */
function listImages(dir: string): string[] {
    return existsSync(dir) ? readdirSync(dir).filter((file) => file.endsWith('.png')) : [];
}
