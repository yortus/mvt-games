/**
 * Compares images that changed with what they were before, and shows them on
 * sheets, for the `v-snap upgrade-browser` command and for a run of the
 * tests. Each image has a row: before, after, and with the pixels that changed
 * marked, as in a failed test's diff.
 *
 * What a row shows depends on what changed the image. A browser often changes
 * only a few pixels, so a row shows the part that changed, enlarged. If the
 * pixels are few and far apart, it shows the part around the one that changed
 * the most. Your code can change anything, so you need to see all of a change.
 * A row then shows the whole image, or if the change is small, all of the
 * part that changed, enlarged.
 */

import type { VisualRect } from '../protocol.ts';
import { compareImages } from './compare.ts';
import { decodePng, type RgbaImage } from './png.ts';
import { cropImage, drawSheets, type SheetPicture, zoomImage } from './sheets.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** An image before and after a change, as PNG files, with the labels for each on a sheet. */
export interface ChangedPair {
    /** The path of the image's reference. */
    readonly reference: string;
    readonly before: Uint8Array;
    readonly after: Uint8Array;
    readonly labels: { readonly before: RgbaImage; readonly after: RgbaImage; readonly changed: RgbaImage };
    /** Whether different shader compilers drew the two, so that some pixels may differ a little more than the tolerance (see compare.ts). */
    readonly isAcrossShaderCompilers?: boolean;
}

/** What changed some images: another browser, or a change to the project's code. */
export type ChangeCause = 'browser' | 'code';

/** How an image changed. */
export interface ImageChange {
    readonly reference: string;
    /** The number of pixels that changed, or for a change to the code, that changed by more than is allowed, if any did. Then the most that a channel changed by, from 0 to 255, and the smallest rectangle that holds them. If the size changed, it's undefined. */
    readonly pixels: { readonly count: number; readonly maxDelta: number; readonly rect: VisualRect } | undefined;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The most images that the sheets show. */
export const MAX_IMAGES_ON_SHEETS = 50;

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Returns how each image changed, largest change first, and sheets of the largest. */
export function compareChanges(pairs: readonly ChangedPair[], options: { readonly cause: ChangeCause }): { readonly changes: readonly ImageChange[]; readonly sheets: readonly RgbaImage[] } {
    const compared = pairs.map((pair) => ({ pair, ...findChange(pair, options.cause) }));
    compared.sort((a, b) => measureChange(b.change) - measureChange(a.change));
    const items = compared.slice(0, MAX_IMAGES_ON_SHEETS).map(({ pair, part }) => createItem(pair, part));
    return {
        changes: compared.map(({ change }) => change),
        sheets: drawSheets(items, { isRowEach: true }).map((sheet) => sheet.image),
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * The least of an image that a sheet shows each way, in the image's pixels, and
 * the space that it shows around a change. A change to the code has more around
 * it, so that you can tell which part of the view it's in.
 */
const PART_SIZES = {
    browser: { min: 50, margin: 10 },
    code: { min: 100, margin: 20 },
} as const;

/** If a smaller share than this of the pixels around a change differ, from 0 to 1, a sheet shows only the part around the largest difference. */
const MIN_CHANGED_SHARE = 0.05;

/** If the part that the code changed is a smaller share than this of an image, from 0 to 1, a sheet shows that part, enlarged, and not the whole image. */
const SMALL_CHANGE_SHARE = 0.1;

/** The size that a part is enlarged to fit, and the most times that it's enlarged. */
const ENLARGED_SIZE = 400;
const MAX_ZOOM = 8;

/** Finds how an image changed, and which part of it to show. If the part is undefined, the sheet shows all of the image, as when its size changed. */
function findChange({ reference, before, after, isAcrossShaderCompilers }: ChangedPair, cause: ChangeCause): { readonly change: ImageChange; readonly part: VisualRect | undefined } {
    const expected = decodePng(before);
    const actual = decodePng(after);
    if (expected.width !== actual.width || expected.height !== actual.height) return { change: { reference, pixels: undefined }, part: undefined };
    const { changed, exceeded, maxDelta, changedRect, wholeRect, largestAt } = compareImages({ expected, actual, isAcrossShaderCompilers });
    const largest = { ...largestAt, width: 1, height: 1 };
    if (cause === 'code') {
        const rect = changedRect ?? largest;
        const part = widenRect(rect, cause);
        const isSmall = part.width * part.height < expected.width * expected.height * SMALL_CHANGE_SHARE;
        return { change: { reference, pixels: { count: exceeded > 0 ? exceeded : changed, maxDelta, rect } }, part: isSmall ? part : undefined };
    }
    const rect = wholeRect ?? largest;
    const whole = widenRect(rect, cause);
    const { min } = PART_SIZES[cause];
    const isSparse = changed < whole.width * whole.height * MIN_CHANGED_SHARE;
    const isSmall = whole.width <= min && whole.height <= min;
    return { change: { reference, pixels: { count: changed, maxDelta, rect } }, part: isSparse && !isSmall ? widenRect(largest, cause) : whole };
}

/** Returns a number to sort changes by. A new size comes before any change in pixels. */
function measureChange({ pixels }: ImageChange): number {
    return pixels === undefined ? Infinity : pixels.count * pixels.maxDelta;
}

/**
 * Returns an image's pictures on a sheet: a part of it before and after, and
 * with the pixels that changed marked. If the part is undefined, they show all
 * of it. If the image's size changed, its pixels can't be compared, so only the
 * first two are there.
 */
function createItem({ before, after, labels, isAcrossShaderCompilers }: ChangedPair, rect: VisualRect | undefined): SheetPicture[] {
    const expected = decodePng(before);
    const actual = decodePng(after);
    const images = [{ label: labels.before, image: expected }, { label: labels.after, image: actual }];
    if (expected.width === actual.width && expected.height === actual.height) images.push({ label: labels.changed, image: compareImages({ expected, actual, isAcrossShaderCompilers }).diff });
    return images.map(({ label, image }) => {
        const part = rect === undefined ? image : cropImage(image, rect) ?? image;
        const zoom = Math.min(Math.max(Math.floor(ENLARGED_SIZE / Math.max(part.width, part.height)), 1), MAX_ZOOM);
        return { label, picture: zoomImage(part, zoom) };
    });
}

/** Returns a rectangle with some space around it. It may reach outside the image. */
function widenRect(rect: VisualRect, cause: ChangeCause): VisualRect {
    const { min, margin } = PART_SIZES[cause];
    const width = Math.max(rect.width + 2 * margin, min);
    const height = Math.max(rect.height + 2 * margin, min);
    return { x: rect.x - Math.floor((width - rect.width) / 2), y: rect.y - Math.floor((height - rect.height) / 2), width, height };
}
