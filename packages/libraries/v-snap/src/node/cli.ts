#!/usr/bin/env node
/**
 * The `v-snap` command. `v-snap draw <file>...` draws the views of visual test
 * files, and prints where the images are. `v-snap upgrade-browser` moves a
 * project's visual tests to a newer browser, and prints what that changed.
 */

import { parseArgs, stripVTControlCharacters } from 'node:util';
import { describeDrawing, hasFailed } from './describe-drawing.ts';
import { describeUpgrade, needsFixes } from './describe-upgrade.ts';
import { drawFiles, type DrawOptions, REFERENCE_SET } from './draw-files.ts';
import { toAbsolutePath } from './open-vitest.ts';
import { LAST_SET } from './picture-folder.ts';
import type { CropRect } from './sheets.ts';
import { upgradeBrowser } from './upgrade-browser.ts';

const USAGE = `Usage: v-snap draw <file>... [options]
       v-snap upgrade-browser [options]

v-snap draw draws every view that a visual test file poses, without testing it,
and saves the pictures in .vsnap/ in the project's root. Name several files to
draw them all in one run, which takes less time than a run for each.

  -t, --testNamePattern <name>   Draw only the pictures whose names match
  --crop <x,y,width,height>      Show only this part of each picture on the sheet
  --zoom <n>                     Enlarge the pictures on the sheet n times
  --beside <set>                 Show each picture beside an earlier one, and leave
                                 out those that are the same. The set is last, the
                                 pictures before the latest change; reference, the
                                 tests' reference images; or a name used with --keep
  --keep <name>                  Keep the pictures, for a later --beside <name>
  --config <path>                Use this Vitest config, not the nearest that covers the files

v-snap upgrade-browser moves the visual tests in this folder to the newest
browser that v-snap can draw with. First it checks that every image matches its
reference in the current browser, so any change comes from the new browser, and
not from your code. Then it updates the references that the new browser changes,
and vsnap-browser.json. If a test fails because its reference came from another
browser, such as after a merge, it updates that reference.

  --config <path>                Use this Vitest config, not the nearest with visual tests

With -h or --help, v-snap prints this message.`;

try {
    const request = readArguments(process.argv.slice(2));
    if (request === undefined) {
        console.log(USAGE);
    }
    else if (request.command === 'draw') {
        const drawing = await drawFiles(request.options);
        print(describeDrawing(drawing));
        if (hasFailed(drawing)) process.exitCode = 1;
    }
    else {
        // The upgrade changes the folder that the process runs in.
        const folder = toAbsolutePath('.');
        const upgrade = await upgradeBrowser({ folder, config: request.config, onStep: (text) => console.error(text) });
        print(`\n${describeUpgrade(upgrade, folder)}`);
        // Vitest sets the exit code if a test fails, which the command may have put right.
        process.exitCode = needsFixes(upgrade) ? 1 : 0;
    }
}
catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Prints what a command did. Vitest colours its errors on Windows even when
 * the output goes to a file or another program, where the colours' codes would
 * be in the way, so they are only kept for a terminal.
 */
function print(text: string): void {
    console.log(process.stdout.isTTY ? text : stripVTControlCharacters(text));
}

/** What the arguments ask for. */
type Request =
    | { readonly command: 'draw'; readonly options: DrawOptions }
    | { readonly command: 'upgrade-browser'; readonly config: string | undefined };

/** Returns what the arguments ask for, or undefined if they ask for help. It throws if they are wrong. */
function readArguments(args: readonly string[]): Request | undefined {
    const { values, positionals } = parseArgs({
        args: [...args],
        allowPositionals: true,
        options: {
            testNamePattern: { type: 'string', short: 't' },
            crop: { type: 'string' },
            zoom: { type: 'string' },
            beside: { type: 'string' },
            keep: { type: 'string' },
            config: { type: 'string' },
            help: { type: 'boolean', short: 'h' },
        },
    });
    if (values.help === true || positionals.length === 0) return undefined;
    const [command, ...files] = positionals;
    if (command === 'upgrade-browser') {
        const { config, ...others } = values;
        if (files.length > 0 || Object.keys(others).length > 0) throw new Error(`v-snap upgrade-browser takes only the --config option.\n\n${USAGE}`);
        return { command, config };
    }
    if (command !== 'draw') throw new Error(`v-snap doesn't have a command named '${command}'.\n\n${USAGE}`);
    if (files.length === 0) throw new Error(`v-snap draw takes the visual test files to draw.\n\n${USAGE}`);
    return {
        command,
        options: {
            files,
            testNamePattern: values.testNamePattern,
            crop: readCrop(values.crop),
            zoom: readZoom(values.zoom),
            beside: values.beside,
            keep: readKeep(values.keep),
            config: values.config,
        },
    };
}

function readCrop(text: string | undefined): CropRect | undefined {
    if (text === undefined) return undefined;
    const match = /^(\d+),(\d+),(\d+),(\d+)$/.exec(text.replaceAll(' ', ''));
    const [x, y, width, height] = (match?.slice(1) ?? []).map(Number);
    if (match === null || width === 0 || height === 0) throw new Error(`--crop takes four whole numbers, x,y,width,height, such as --crop 200,60,120,90, but got '${text}'.`);
    return { x, y, width, height };
}

function readZoom(text: string | undefined): number | undefined {
    if (text === undefined) return undefined;
    if (!/^[1-9]\d*$/.test(text)) throw new Error(`--zoom takes a whole number, such as --zoom 4, but got '${text}'.`);
    return Number(text);
}

/** Checks the name of a set to keep, which is also the name of its folder. */
function readKeep(name: string | undefined): string | undefined {
    if (name === undefined) return undefined;
    if (name === LAST_SET || name === REFERENCE_SET) throw new Error(`--keep can't use the name '${name}', since --beside ${name} has a meaning of its own.`);
    if (!/^[\p{L}\p{N}]+(?:[-_.][\p{L}\p{N}]+)*$/u.test(name)) throw new Error(`--keep takes a name of letters and digits, which may have hyphens between them, such as --keep before-tuning, but got '${name}'.`);
    return name;
}
