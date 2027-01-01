import { stripVTControlCharacters } from 'node:util';
import { describeChangeLog } from './describe-change-log.ts';
import type { Drawing, DrawnFile, DrawnPicture, SavedImage } from './draw-files.ts';
import { LAST_SET } from './picture-folder.ts';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the text that the `v-snap draw` command prints. For each file, it
 * has the image to open first, then the folder of the pictures, then what the
 * poses wrote, and what went wrong.
 *
 * Agents often read only the last few lines of what a command prints. So
 * unless the text is short, it ends with a line for each thing that went
 * wrong, then the images to open.
 */
export function describeDrawing(drawing: Drawing): string {
    const { files, logs, errors } = drawing;
    const isEmpty = files.every((file) => file.tests.length === 0);
    const lines = files.flatMap((file) => {
        const own = describeFile(file, { beside: drawing.beside, isEmpty });
        // The file's name takes the place of the blank line that its errors start with.
        return files.length === 1 ? own : ['', toSlashes(file.path), ...own[0] === '' ? own.slice(1) : own];
    });
    if (logs.length > 0) lines.push('', 'Outside the poses', ...logs.flatMap((log) => toRows('log', log)));
    for (const error of errors) lines.push('', error);
    const failures = listFailures(drawing);
    const images = files.flatMap((file): readonly SavedImage[] => file.sheets.length > 0 ? file.sheets : file.pictures.length === 1 ? file.pictures : []);
    const isShort = failures.length === 0 && lines.length <= SHORT_OUTPUT;
    if (failures.length > 0) lines.push('', describeFailureCount(drawing), ...failures.map((failure) => `  ${failure}`));
    if (!isShort && images.length > 0) lines.push('', ...images.map((image, i) => toRow(i === 0 ? 'open' : '', toSlashes(image.file))));
    return lines.join('\n').replace(/^\n+/, '');
}

/** Returns whether any part of a drawing failed, or it drew nothing, which makes the command exit with an error. */
export function hasFailed(drawing: Drawing): boolean {
    return listFailures(drawing).length > 0 || drawing.files.every((file) => file.tests.length === 0);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The width of the column of labels. */
const LABEL_WIDTH = 12;

/** The most lines that an output may have without a summary at its end. */
const SHORT_OUTPUT = 3;

/** What Vitest prints before the error that caused another. */
const CAUSE = 'Caused by: ';

/** The most characters of an error to show in the summary. */
const MOST_ERROR = 300;

/** Returns what the command prints for one file. */
function describeFile(file: DrawnFile, options: {
    readonly beside: string | undefined;
    /** Whether none of the files has a picture. */
    readonly isEmpty: boolean;
}): string[] {
    const { pictures, tests, sheets } = file;
    const { beside } = options;
    const failed = tests.filter((test) => test.errors.length > 0);
    const sizes = new Set(pictures.map(describeSize));
    const describePicture = (picture: DrawnPicture): string => {
        const name = picture.frame?.label ?? picture.test;
        return sizes.size > 1 && picture.frame === undefined ? `${name}, ${describeSize(picture)}` : name;
    };
    const comparedWith = pictures.some((picture) => picture.change !== undefined) ? beside : undefined;
    const lines: string[] = [];
    for (const sheet of sheets) {
        const strip = sheet.pictures[0].frame === undefined ? undefined : sheet.pictures[0].test;
        lines.push(toRow('sheet', `${describeImage(sheet)}, ${count(sheet.pictures.length, strip === undefined ? 'picture' : 'frame')}`));
        if (strip !== undefined) lines.push(toRow('', `${strip}${describeTimes(sheet.pictures, comparedWith)}`));
        if (strip !== undefined && !isListed(sheet.pictures, comparedWith)) continue;
        for (const picture of sheet.pictures) lines.push(toRow('', `${strip === undefined ? '' : '  '}${describePicture(picture)}${describeChange(picture, comparedWith)}`));
    }
    const isAlone = sheets.length === 0 && pictures.length === 1;
    if (isAlone) lines.push(toRow('picture', describeImage(pictures[0])), toRow('', nameInFull(pictures[0])));
    if (beside !== undefined && pictures.length > 0) lines.push(...describeComparison(file, beside));
    if (!isAlone && pictures.length > 0) lines.push(toRow('pictures', `${toSlashes(file.folder)}/${sizes.size === 1 ? `   each ${[...sizes][0]}` : ''}`));
    if (file.keep !== undefined) lines.push(toRow('kept', `as ${file.keep}. To compare with them later, use --beside ${file.keep}`));
    if (tests.length === 0 && file.errors.length === 0) lines.push(...describeNoPictures(file.skipped, options));
    for (const test of tests) {
        if (test.logs.length === 0 && test.notes.length === 0 && test.changeLog.length === 0) continue;
        lines.push('', test.name);
        for (const log of test.logs) lines.push(...toRows('log', log));
        for (const note of test.notes) lines.push(...toRows('note', note));
        lines.push(...describeChangeLog(test.changeLog).map((row, i) => toRow(i === 0 ? 'changes' : '', row)));
    }
    for (const test of failed) {
        const isPartial = pictures.some((picture) => picture.test === test.name);
        lines.push('', `${test.name}: couldn't be drawn${isPartial ? ' in full' : ''}`, ...test.errors);
    }
    for (const error of file.errors) lines.push('', error);
    return lines;
}

/** Returns a line for each thing that went wrong: where, and the start of its error. */
function listFailures({ files, errors, loadErrors }: Drawing): string[] {
    const failures = [
        ...files.flatMap((file) => [
            ...file.errors.map((error) => `${toSlashes(file.path)}: ${shortenError(error)}`),
            ...file.tests.filter((test) => test.errors.length > 0).map((test) => {
                const name = files.length === 1 ? test.name : `${toSlashes(file.path)}, ${test.name}`;
                return `${name}: ${shortenError(test.errors[0])}`;
            }),
        ]),
        ...errors.map(shortenError),
    ];
    // A pose may handle a failed import itself, so one alone isn't a failure.
    return failures.length === 0 ? [] : [...failures, ...loadErrors.map(shortenError)];
}

/** Returns what comes before the list of what went wrong: how many poses failed, and how many files didn't load. */
function describeFailureCount({ files }: Drawing): string {
    const tests = files.flatMap((file) => file.tests);
    const failed = tests.filter((test) => test.errors.length > 0);
    const broken = files.filter((file) => file.errors.length > 0);
    const parts = [
        ...failed.length === 0 ? [] : [`${failed.length} of ${count(tests.length, 'pose')}`],
        ...broken.length === 0 ? [] : [count(broken.length, 'file')],
    ];
    return parts.length === 0 ? 'What went wrong:' : `${parts.join(' and ')} couldn't be drawn, or not in full:`;
}

/** Returns the line of an error that says the most: its message, or that of what caused it. */
function shortenError(error: string): string {
    const lines = stripVTControlCharacters(error).split('\n').map((text) => text.trim()).filter((text) => text !== '');
    const line = lines.filter((text) => text.startsWith(CAUSE)).at(-1)?.slice(CAUSE.length) ?? lines[0] ?? '';
    return line.length > MOST_ERROR ? `${line.slice(0, MOST_ERROR)}...` : line;
}

function toRow(label: string, text: string): string {
    return `${label.padEnd(LABEL_WIDTH)}${text}`;
}

/** Returns text as rows, with the label beside the first line. */
function toRows(label: string, text: string): string[] {
    return text.split('\n').map((line, i) => toRow(i === 0 ? label : '', line));
}

/** Says why a file drew nothing. If no file drew anything, it also names the tests, so that a mistake in `-t` is quick to put right. */
function describeNoPictures(skipped: readonly string[], { isEmpty }: { readonly isEmpty: boolean }): string[] {
    if (skipped.length === 0) return ['The file has no visual tests, so there is nothing to draw.'];
    if (!isEmpty) return ['No pictures were drawn, since its tests are skipped, or -t leaves them out.'];
    return ['No pictures were drawn, since these tests are skipped, or -t leaves them out:', ...skipped.map((name) => `  ${name}`)];
}

/** Returns what follows a picture's name on a sheet that shows it beside another: what changed, in the form that `--crop` takes. */
function describeChange(picture: DrawnPicture, beside: string | undefined): string {
    const { change } = picture;
    if (beside === undefined) return '';
    if (change === undefined) return `: shown alone, without a ${beside} picture`;
    if (change.outcome === 'size') return `: was ${change.width} x ${change.height}, and is now ${describeSize(picture)}`;
    if (change.outcome === 'unchanged') return '';
    const { x, y, width, height } = change.rect;
    return `: ${change.count} ${change.count === 1 ? 'pixel' : 'pixels'} changed, in ${x},${y},${width},${height}`;
}

/** Returns whether a filmstrip's sheet lists its frames: if they are of chosen moments, or are compared with others. Otherwise, their times are regular. */
function isListed(frames: readonly DrawnPicture[], beside: string | undefined): boolean {
    return beside !== undefined || frames.some((picture) => picture.frame?.isMoment === true);
}

/** Returns what follows a filmstrip's name on a sheet that doesn't list its frames: their first and last times. */
function describeTimes(frames: readonly DrawnPicture[], beside: string | undefined): string {
    if (isListed(frames, beside)) return '';
    const last = frames[frames.length - 1];
    return `, ${frames[0].frame?.label}${frames.length === 1 ? '' : ` to ${last.frame?.label}`}`;
}

/** Names the pictures that are the same as those beside them. It also says when there is nothing to compare with, and when `last` is older than it may seem. */
function describeComparison(file: DrawnFile, beside: string): string[] {
    const { pictures } = file;
    if (pictures.every((picture) => picture.change === undefined)) return [toRow('beside', `there aren't any ${beside} pictures to show yet`)];
    const unchanged = pictures.filter((picture) => picture.change?.outcome === 'unchanged');
    const names = file.tests.flatMap((test) => {
        const own = unchanged.filter((picture) => picture.test === test.name);
        if (own.length === 0) return [];
        if (own[0].frame === undefined) return [test.name];
        const isWhole = own.length === pictures.filter((picture) => picture.test === test.name).length;
        return [isWhole ? `${test.name}, every frame` : `${test.name}: ${own.map((picture) => picture.frame?.label).join('; ')}`];
    });
    const lines = names.map((name, i) => toRow(i === 0 ? 'unchanged' : '', name));
    if (beside === LAST_SET && !file.hasChanged) {
        lines.push(toRow('last', 'from an earlier draw, since this one drew the same pictures as the one before it'));
    }
    return lines;
}

function nameInFull(picture: DrawnPicture): string {
    return picture.frame === undefined ? picture.test : `${picture.test}, ${picture.frame.label}`;
}

function count(n: number, noun: string): string {
    return `${n} ${noun}${n === 1 ? '' : 's'}`;
}

function describeImage(image: SavedImage): string {
    return `${toSlashes(image.file)}   ${describeSize(image)}`;
}

function describeSize(image: SavedImage): string {
    return `${image.width} x ${image.height}`;
}

function toSlashes(path: string): string {
    return path.replaceAll('\\', '/');
}
