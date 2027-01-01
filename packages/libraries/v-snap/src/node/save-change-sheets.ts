/**
 * The sheets of the images that a run of the tests changed: those that
 * failed, and those that `-u` updated. They let you look at every change at
 * once, in place of opening a reference, an actual image and a diff for each.
 *
 * They go in `.vitest/vsnap/`, in the project's own part of it. Each run
 * replaces the earlier run's, so a sheet is never of changes that are gone.
 */

import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { compareChanges, type ImageChange } from './compare-changes.ts';
import { toOutputBase } from './paths.ts';
import type { RgbaImage } from './png.ts';
import { saveSheets } from './save-sheets.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** An image that a run found to have changed, as the run keeps it until its end. A run can have many, so it keeps paths where it can. */
export interface RecordedChange {
    /** The path of the image's reference. */
    readonly reference: string;
    /** The reference's file from before the run updated it. If the test failed, it's undefined, since the reference is still there. */
    readonly replaced: Uint8Array | undefined;
    /** The path of the new image, which is the reference itself once it's updated. */
    readonly actual: string;
    readonly isAcrossShaderCompilers: boolean;
    /** The labels for a sheet, which the page draws and sends after the image is judged. */
    labels: ChangeLabels | undefined;
}

/** The labels for an image on a sheet: before its change, after it, and the pixels that changed. */
export interface ChangeLabels {
    readonly before: RgbaImage;
    readonly after: RgbaImage;
    readonly changed: RgbaImage;
}

/** What the sheets show. */
export interface ChangeSheets {
    /** Every change, largest first. The sheets may show only the first of them. */
    readonly changes: readonly ImageChange[];
    /** The sheets' absolute paths. */
    readonly sheets: readonly string[];
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Saves sheets of a run's changes, in place of the project's earlier ones. Without any changes, it only deletes those. */
export function saveChangeSheets(options: {
    /** The project's root, and its name, since two projects may have one root. */
    readonly root: string;
    readonly projectName: string;
    readonly recorded: readonly RecordedChange[];
}): ChangeSheets {
    const pairs = options.recorded.flatMap(({ reference, replaced, actual, labels, isAcrossShaderCompilers }) => {
        // If the page was lost before it sent the labels, the run has an error of its own.
        if (labels === undefined) return [];
        return [{ reference, before: replaced ?? readFileSync(reference), after: readFileSync(actual), labels, isAcrossShaderCompilers }];
    });
    const { changes, sheets } = compareChanges(pairs, { cause: 'code' });
    const dir = join(toOutputBase(options.root), 'changes', basename(options.projectName.replace(/[^\p{L}\p{N}/._-]+/gu, '-')));
    return { changes, sheets: saveSheets(dir, sheets) };
}
