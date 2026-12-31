#!/usr/bin/env node
/**
 * The `v-snap` command. `v-snap draw <file>` draws the views of a visual test
 * file, and prints where the images are.
 */

import { parseArgs } from 'node:util';
import { describeDrawing, hasFailed } from './describe-drawing.ts';
import { drawFile, type DrawOptions, REFERENCE_SET } from './draw-file.ts';
import { LAST_SET } from './picture-folder.ts';
import type { CropRect } from './sheets.ts';

const USAGE = `Usage: v-snap draw <file> [options]

Draws every view that a visual test file poses, without testing it, and saves
the pictures in .vsnap/ in the project's root.

Options:
  -t, --testNamePattern <name>   Draw only the pictures whose names match
  --crop <x,y,width,height>      Show only this part of each picture on the sheet
  --zoom <n>                     Enlarge the pictures on the sheet n times
  --beside <set>                 Show each picture beside an earlier one, and leave
                                 out those that are the same. The set is last, the
                                 pictures before the latest change; reference, the
                                 tests' reference images; or a name used with --keep
  --keep <name>                  Keep the pictures, for a later --beside <name>
  --config <path>                Use this Vitest config, not the nearest that covers the file
  -h, --help                     Print this message`;

try {
    const options = readArguments(process.argv.slice(2));
    if (options === undefined) {
        console.log(USAGE);
    }
    else {
        const drawing = await drawFile(options);
        console.log(describeDrawing(drawing));
        if (hasFailed(drawing)) process.exitCode = 1;
    }
}
catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns what the arguments ask for, or undefined if they ask for help. It throws if they are wrong. */
function readArguments(args: readonly string[]): DrawOptions | undefined {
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
    const [command, file, ...rest] = positionals;
    if (command !== 'draw') throw new Error(`v-snap doesn't have a command named '${command}'.\n\n${USAGE}`);
    if (file === undefined || rest.length > 0) throw new Error(`v-snap draw takes one file.\n\n${USAGE}`);
    return {
        file,
        testNamePattern: values.testNamePattern,
        crop: readCrop(values.crop),
        zoom: readZoom(values.zoom),
        beside: values.beside,
        keep: readKeep(values.keep),
        config: values.config,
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
