/**
 * Compares the images that the `v-snap upgrade-browser` command changed with
 * what they were before, and shows them on sheets. A browser often changes
 * only a few pixels, so a sheet shows the part of each image that changed,
 * enlarged. If they are few and far apart, it shows the part around the one
 * that changed the most. Even enlarged, a small change is hard to see, so a
 * third picture marks the pixels that changed, as a failed test's diff does.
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
}

/** How an image changed. */
export interface ImageChange {
    readonly reference: string;
    /** The number of pixels that changed, the most that a channel changed by, from 0 to 255, and the smallest rectangle that holds them. If the size changed, it's undefined. */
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
export function compareChanges(pairs: readonly ChangedPair[]): { readonly changes: readonly ImageChange[]; readonly sheets: readonly RgbaImage[] } {
    const compared = pairs.map((pair) => ({ pair, ...findChange(pair) }));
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

/** The least of an image that a sheet shows each way, in the image's pixels, and the space that it shows around a change. */
const MIN_PART_SIZE = 50;
const PART_MARGIN = 10;

/** If a smaller share than this of the pixels around a change differ, from 0 to 1, a sheet shows only the part around the largest difference. */
const MIN_CHANGED_SHARE = 0.05;

/** The size that a part is enlarged to fit, and the most times that it's enlarged. */
const ENLARGED_SIZE = 400;
const MAX_ZOOM = 8;

/** Finds how an image changed, and which part of it to show. If its size changed, the part is undefined, which shows all of it. */
function findChange({ reference, before, after }: ChangedPair): { readonly change: ImageChange; readonly part: VisualRect | undefined } {
    const expected = decodePng(before);
    const actual = decodePng(after);
    if (expected.width !== actual.width || expected.height !== actual.height) return { change: { reference, pixels: undefined }, part: undefined };
    const { changed, maxDelta, wholeRect, largestAt } = compareImages({ expected, actual });
    const largest = { ...largestAt, width: 1, height: 1 };
    const rect = wholeRect ?? largest;
    const whole = widenRect(rect);
    const isSparse = changed < whole.width * whole.height * MIN_CHANGED_SHARE;
    const isSmall = whole.width <= MIN_PART_SIZE && whole.height <= MIN_PART_SIZE;
    return { change: { reference, pixels: { count: changed, maxDelta, rect } }, part: isSparse && !isSmall ? widenRect(largest) : whole };
}

/** Returns a number to sort changes by. A new size comes before any change in pixels. */
function measureChange({ pixels }: ImageChange): number {
    return pixels === undefined ? Infinity : pixels.count * pixels.maxDelta;
}

/**
 * Returns an image's pictures on a sheet: a part of it before and after, and
 * with the pixels that changed marked. If the part is undefined, since the
 * image's size changed, they are all of it, before and after.
 */
function createItem({ before, after, labels }: ChangedPair, rect: VisualRect | undefined): SheetPicture[] {
    const expected = decodePng(before);
    const actual = decodePng(after);
    const images = [{ label: labels.before, image: expected }, { label: labels.after, image: actual }];
    if (rect !== undefined) images.push({ label: labels.changed, image: compareImages({ expected, actual }).diff });
    return images.map(({ label, image }) => {
        const part = rect === undefined ? image : cropImage(image, rect) ?? image;
        const zoom = Math.min(Math.max(Math.floor(ENLARGED_SIZE / Math.max(part.width, part.height)), 1), MAX_ZOOM);
        return { label, picture: zoomImage(part, zoom) };
    });
}

/** Returns a rectangle with some space around it. It may reach outside the image. */
function widenRect(rect: VisualRect): VisualRect {
    const width = Math.max(rect.width + 2 * PART_MARGIN, MIN_PART_SIZE);
    const height = Math.max(rect.height + 2 * PART_MARGIN, MIN_PART_SIZE);
    return { x: rect.x - Math.floor((width - rect.width) / 2), y: rect.y - Math.floor((height - rect.height) / 2), width, height };
}
