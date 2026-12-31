import { describeChangeLog } from './describe-change-log.ts';
import type { Drawing, DrawnPicture, SavedImage } from './draw-file.ts';
import { LAST_SET } from './picture-folder.ts';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the text that the `v-snap draw` command prints: the image to open
 * first, then the folder of the pictures, then what the poses wrote, and what
 * went wrong.
 */
export function describeDrawing(drawing: Drawing): string {
    const { pictures, tests, beside, sheets } = drawing;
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
    if (beside !== undefined && pictures.length > 0) lines.push(...describeComparison(drawing, beside));
    if (!isAlone && pictures.length > 0) lines.push(toRow('pictures', `${toSlashes(drawing.folder)}/${sizes.size === 1 ? `   each ${[...sizes][0]}` : ''}`));
    if (drawing.keep !== undefined) lines.push(toRow('kept', `as ${drawing.keep}. To compare with them later, use --beside ${drawing.keep}`));
    if (tests.length === 0 && drawing.errors.length === 0) lines.push(...describeNoPictures(drawing.skipped));
    for (const log of drawing.logs) lines.push(...toRows('log', log));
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
    for (const error of drawing.errors) lines.push('', error);
    if (failed.length > 0) lines.push('', `${failed.length} of ${tests.length} couldn't be drawn, or not in full.`);
    return lines.join('\n').replace(/^\n+/, '');
}

/** Returns whether any part of a drawing failed, or it drew nothing, which makes the command exit with an error. */
export function hasFailed(drawing: Drawing): boolean {
    return drawing.errors.length > 0 || drawing.tests.length === 0 || drawing.tests.some((test) => test.errors.length > 0);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The width of the column of labels. */
const LABEL_WIDTH = 12;

function toRow(label: string, text: string): string {
    return `${label.padEnd(LABEL_WIDTH)}${text}`;
}

/** Returns text as rows, with the label beside the first line. */
function toRows(label: string, text: string): string[] {
    return text.split('\n').map((line, i) => toRow(i === 0 ? label : '', line));
}

/** Says why a file drew nothing, and names its tests, so that a mistake in `-t` is quick to put right. */
function describeNoPictures(skipped: readonly string[]): string[] {
    if (skipped.length === 0) return ['The file has no visual tests, so there is nothing to draw.'];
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
function describeComparison(drawing: Drawing, beside: string): string[] {
    const { pictures } = drawing;
    if (pictures.every((picture) => picture.change === undefined)) return [toRow('beside', `there aren't any ${beside} pictures to show yet`)];
    const unchanged = pictures.filter((picture) => picture.change?.outcome === 'unchanged');
    const names = drawing.tests.flatMap((test) => {
        const own = unchanged.filter((picture) => picture.test === test.name);
        if (own.length === 0) return [];
        if (own[0].frame === undefined) return [test.name];
        const isWhole = own.length === pictures.filter((picture) => picture.test === test.name).length;
        return [isWhole ? `${test.name}, every frame` : `${test.name}: ${own.map((picture) => picture.frame?.label).join('; ')}`];
    });
    const lines = names.map((name, i) => toRow(i === 0 ? 'unchanged' : '', name));
    if (beside === LAST_SET && !drawing.hasChanged) {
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
