import { commands } from 'vitest/browser';
import { expect } from 'vitest';
import { toImageName } from '../image-name';
import type { VisualCommands, VisualScope, VisualSession, VisualVerdict } from '../protocol';
import { toUpdateCommand } from './update-command';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** The visual tests' browser commands, given their types from `VisualCommands`. */
export const visualCommands = commands as unknown as VisualCommands;

/**
 * Returns a test's image name, with the test's full name, which joins the
 * test's describe blocks and its name. The image name is the file name of
 * the test's reference image, without `.png`. It comes from the test's own
 * name, not from Vitest's state of the running test, which another test
 * could change.
 */
export function nameImage(fullTestName: string): { readonly name: string; readonly test: string } {
    return { name: toImageName(fullTestName), test: fullTestName };
}

/**
 * Returns the session for a scope, which holds the hashes of the references
 * in scope. The scope is the running test file, or the calibration set. The
 * page asks Node for each scope's session only once, and keeps it.
 */
export function openSession(scope: VisualScope): Promise<VisualSession> {
    const key = scope.isCalibration === true ? 'calibration' : expect.getState().testPath ?? '';
    let session = sessions.get(key);
    if (session === undefined) {
        session = visualCommands.openVisualSession(scope);
        sessions.set(key, session);
    }
    return session;
}

/**
 * Returns an image's hash, which is made from its size and the SHA-256 of
 * its pixels. It is the same hash that Node computes in `src/node/png.ts`.
 */
export async function hashPixels(width: number, height: number, pixels: Uint8Array): Promise<string> {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', pixels as Uint8Array<ArrayBuffer>));
    let hex = '';
    for (let i = 0; i < 16; i++) hex += digest[i].toString(16).padStart(2, '0');
    return `${width}x${height}:${hex}`;
}

export function toBase64(bytes: Uint8Array): string {
    return (bytes as Uint8Array & { toBase64: () => string }).toBase64();
}

/**
 * Returns whether a verdict passes. It passes when the actual image is
 * identical to its reference, is within the tolerance, or was just written
 * as the reference.
 */
export function isPass(verdict: VisualVerdict): boolean {
    return verdict.outcome === 'same' || verdict.outcome === 'within-tolerance' || verdict.outcome === 'updated' || verdict.outcome === 'added';
}

/**
 * Describes how much of the actual image differs, and where. For example, it
 * returns '36 pixels, by up to 219 of 255, in the 2x18 pixels at (120, 40)'.
 */
export function describeDifference(verdict: VisualVerdict): string {
    const rect = verdict.changedRect;
    const where = rect === undefined ? '' : `, in the ${rect.width}x${rect.height} pixels at (${rect.x}, ${rect.y})`;
    return `${verdict.changed} pixels, by up to ${verdict.maxDelta} of 255${where}`;
}

/**
 * Returns the error message for a test whose actual image didn't pass, given
 * the image name and the test's full name. It says what differs, where to
 * look, and what to run.
 */
export function describeFailure(name: string, verdict: VisualVerdict, testName?: string): string {
    // The command accepts this test's image alone.
    const update = toUpdateCommand({ testFile: verdict.testFile, testName });
    switch (verdict.outcome) {
        case 'new':
            return `Image '${name}' is new, and this run writes no new reference images, as Vitest writes no new snapshots in CI. Run ${update} where it can, and review ${verdict.actualFile ?? verdict.referenceFile}.`;
        case 'size':
            return `Image '${name}' changed size from ${verdict.referenceSize}.${describeBrowsers(verdict)} See ${verdict.actualFile}. If the change is intended, run ${update}.`;
        case 'unsound':
            return `Image '${name}' matches its reference, ${verdict.referenceFile}, but the reference ${verdict.problem}. Something other than v-snap wrote it, or changed it since, such as an image optimiser. `
                + `This run writes no references, as in CI. Run ${update}, or the tests outside CI, to rewrite it, and commit it.`;
        case 'case':
            return `Image '${name}' has the reference ${verdict.caseFile}, whose name differs from ${verdict.referenceFile} only in case, as after a test is renamed so. `
                + `Linux tells the two names apart, so the test would fail there. Run ${update} to rename the reference.`;
        default: {
            const where = `The actual image is ${verdict.actualFile}, the reference image is ${verdict.referenceFile}, and the diff is ${verdict.diffFile}`;
            return `Image '${name}' differs from its reference in ${describeDifference(verdict)}.${describeBrowsers(verdict)}${describeShaderCompilers(verdict)} ${where}. If the change is intended, run ${update}.`;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Returns some sentences, with a space before them, that say that the browser
 * may have changed the image. Returns an empty string when it can't have: the
 * same browser drew the reference and the actual image, or the project's last
 * browser upgrade showed that both browsers draw the reference alike.
 */
function describeBrowsers(verdict: VisualVerdict): string {
    const browsers = verdict.browsers;
    if (browsers === undefined) return '';
    const drawn = `Chrome ${browsers.reference} drew the reference, and Chrome ${browsers.image} drew this image`;
    switch (browsers.upgradeCheck) {
        case 'checked':
            return '';
        case 'unchecked':
            return ` ${drawn}. The reference is newer than the project's last browser upgrade, or came from an older branch, so the browser may have changed the image. Run npx v-snap upgrade-browser to find out. If the browser did, the command updates the reference.`;
        case 'unknown':
            return ` Your code probably changed it. But ${drawn}. So if you've just merged an older branch, or upgraded the browser, the browser may have changed it instead. To find out, run npx v-snap upgrade-browser, which updates the reference if so.`;
        case 'no-git':
            return ` ${drawn}, so either your code or the browser may have changed it.`;
    }
}

/**
 * Returns a sentence, with a space before it, that says which shader
 * compilers drew the reference and the actual image, when they differ.
 * Returns an empty string when the same shader compiler drew both.
 */
function describeShaderCompilers(verdict: VisualVerdict): string {
    const compilers = verdict.shaderCompilers;
    if (compilers === undefined) return '';
    const excused = verdict.excused ?? 0;
    const others = excused === 0 ? '' : ` ${excused} more ${excused === 1 ? 'pixel differs' : 'pixels differ'} only that much, in orange in the diff.`;
    return ` The reference was drawn with the ${compilers.reference} shader compiler, and this image with the ${compilers.image} shader compiler, `
        + `so a pixel may also differ by as much as one sample crossing an edge could change it.${others}`;
}

const sessions = new Map<string, Promise<VisualSession>>();
