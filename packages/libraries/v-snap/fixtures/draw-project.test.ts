// The draw command, end to end: each test runs it on the fixture in
// draw-project/, as an agent would, then reads what it printed and saved. The
// fixture's package has a Vite config of its own, nearer than the config
// that calls vsnap(), and the badge is only the right colour if both are
// used. The unit tests' project has a config that is missing, so a run that
// started it would fail.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { PNG } from 'pngjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const PACKAGE = join(import.meta.dirname, 'draw-project', 'packages', 'badge');
const FOLDER = join(PACKAGE, '.vsnap');
const COMMAND = join(import.meta.dirname, '..', 'src', 'node', 'cli.ts');

/** The badge's colour, from the package's own Vite config. */
const BADGE = [0xff, 0x4f, 0x8b, 0xff];

/** Runs the command in the fixture's package, and returns its exit code and what it printed. Its output isn't a terminal. */
function draw(args: readonly string[], colours = { NO_COLOR: '1', FORCE_COLOR: '0' } as Record<string, string>): { status: number | undefined; output: string } {
    // This run's own settings, which Vitest passes to its workers, stay out of the fixture's run.
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('VITEST') && key !== 'TEST' && key !== 'NODE_ENV'));
    const run = spawnSync(process.execPath, [COMMAND, 'draw', ...args], { cwd: PACKAGE, encoding: 'utf8', env: { ...env, ...colours } });
    return { status: run.status ?? undefined, output: `${run.stdout}${run.stderr}` };
}

function readImage(...path: readonly string[]): PNG {
    return PNG.sync.read(readFileSync(join(FOLDER, 'images', ...path)));
}

function pixelAt(image: PNG, x: number, y: number): number[] {
    return [...image.data.subarray((y * image.width + x) * 4, (y * image.width + x) * 4 + 4)];
}

function countBadgePixels(image: PNG): number {
    let count = 0;
    for (let i = 0; i < image.width * image.height; i++) if (BADGE.every((channel, c) => image.data[i * 4 + c] === channel)) count++;
    return count;
}

const deleteFolder = (): void => rmSync(FOLDER, { recursive: true, force: true });

describe('v-snap draw', { timeout: 60_000 }, () => {
    beforeEach(deleteFolder);
    afterEach(deleteFolder);

    it('draws a throwaway file, with the config that covers it, and reports each pose that logs, throws or is blank', () => {
        mkdirSync(FOLDER);
        writeFileSync(join(FOLDER, 'sizes.ts'), `
            import { canvasTest } from 'v-snap';
            import { drawBadge } from '../src/draw-badge';
            canvasTest('small', () => { console.log('scale', 1); return drawBadge(40, 30); });
            canvasTest('broken', () => { throw new Error('the badge is missing'); });
            canvasTest('empty', () => { const canvas = new OffscreenCanvas(20, 20); canvas.getContext('2d'); return canvas; });
        `);
        const { status, output } = draw(['.vsnap/sizes.ts']);
        expect(output).toContain('.vsnap/images/sizes/sheet.png');
        expect(output).toContain('small, 40 x 30');
        expect(output).toMatch(/small\nlog +scale 1\n/);
        expect(output).toMatch(/empty\nnote +blank/);
        expect(output).toContain("broken: couldn't be drawn\nError: the badge is missing");
        expect(status).toBe(1);
        expect(pixelAt(readImage('sizes', 'small.png'), 20, 15)).toEqual(BADGE);
        expect(readdirSync(join(FOLDER, 'images', 'sizes')).sort()).toEqual(['empty.png', 'sheet.png', 'small.png']);
        expect(readFileSync(join(FOLDER, '.gitignore'), 'utf8')).toBe('*\n');
    });

    it('draws the chosen part of the chosen picture of a visual test file, enlarged, and leaves its references alone', () => {
        const tests = join('src', 'visual-tests');
        const { status, output } = draw([join(tests, 'badge.test.ts'), '-t', 'wide', '--crop', '0,0,10,10', '--zoom', '8']);
        expect(output).toContain('sheet.png');
        expect(output).not.toContain('tall');
        expect(status).toBe(0);
        const folder = [...tests.split(/[\\/]/), 'badge'];
        expect(readImage(...folder, 'wide.png')).toMatchObject({ width: 300, height: 40 });
        // The badge starts 4 pixels in, so 6 by 6 of the crop's pixels are its colour.
        const sheet = readImage(...folder, 'sheet.png');
        expect(countBadgePixels(sheet)).toBe(6 * 8 * (6 * 8));
        expect(readdirSync(join(PACKAGE, tests))).toEqual(['badge.test.ts']);
    });

    it('shows each picture that changed beside an earlier one, and names the others', () => {
        mkdirSync(FOLDER);
        const write = (width: number): void => writeFileSync(join(FOLDER, 'sizes.ts'), `
            import { canvasTest } from 'v-snap';
            import { drawBadge } from '../src/draw-badge';
            canvasTest('steady', () => drawBadge(40, 30));
            canvasTest('changing', () => {
                const canvas = drawBadge(40, 30);
                canvas.getContext('2d')?.clearRect(10, 12, ${width}, 5);
                return canvas;
            });
        `);
        write(1);
        expect(draw(['.vsnap/sizes.ts', '--keep', 'first']).output).toContain('--beside first');
        write(2);
        draw(['.vsnap/sizes.ts']);
        write(3);
        const changed = draw(['.vsnap/sizes.ts', '--beside', 'last']);
        expect(changed.output).toContain('1 picture\n');
        expect(changed.output).toContain('changing: 5 pixels changed, in 12,12,1,5\n');
        expect(changed.output).toMatch(/unchanged +steady\n/);
        expect(changed.status).toBe(0);
        // Both pictures are on the sheet, side by side.
        const sheet = readImage('sizes', 'sheet.png');
        expect(sheet.width).toBeGreaterThan(2 * 40);
        expect(countBadgePixels(sheet)).toBe(2 * 32 * 22 - 2 * 5 - 3 * 5);
        // Drawn again without a change, it's still beside the picture from before the change.
        const again = draw(['.vsnap/sizes.ts', '--beside', 'last', '--zoom', '2']);
        expect(again.output).toContain('changing: 5 pixels changed, in 12,12,1,5\n');
        expect(again.output).toMatch(/last +from an earlier draw/);
        expect(draw(['.vsnap/sizes.ts', '--beside', 'first']).output).toContain('changing: 10 pixels changed, in 11,12,2,5\n');
    });

    it('shows a picture beside its reference image, and leaves the reference alone', () => {
        const tests = join(PACKAGE, 'src', 'visual-tests');
        const reference = join(tests, 'badge.wide.png');
        const image = new PNG({ width: 300, height: 40 });
        const bytes = PNG.sync.write(image);
        writeFileSync(reference, bytes);
        try {
            const { status, output } = draw([join(tests, 'badge.test.ts'), '--beside', 'reference']);
            // The reference doesn't record a shader compiler, so it counts as drawn with Subzero. On a machine
            // that draws with LLVM, such as a Mac, the badge's edge pixels are then within what's allowed.
            expect(output).toMatch(/wide, 300 x 40: (9344 pixels changed, in 4,4,292,32|8700 pixels changed, in 5,5,290,30)\n/);
            expect(output).toContain('tall, 40 x 300: shown alone');
            expect(status).toBe(0);
            expect(readFileSync(reference).equals(bytes)).toBe(true);
        }
        finally {
            rmSync(reference);
        }
    });

    it('draws a filmstrip on a sheet of its own, with what changed between its frames, and compares its frames with earlier ones', () => {
        mkdirSync(FOLDER);
        // A badge that moves right by a pixel each tick for 5 ticks, then stays still but for one tick.
        const write = (y: number): void => writeFileSync(join(FOLDER, 'slide.ts'), `
            import { canvasFilmstrip, canvasTest } from 'v-snap';
            import { drawBadge } from '../src/draw-badge';
            canvasTest('still', () => drawBadge(40, 30));
            canvasFilmstrip('the slide', { frames: 4, everyMs: 64 }, () => {
                const view = new OffscreenCanvas(60, 40);
                const ctx = view.getContext('2d')!;
                let tick = 0;
                const paint = () => {
                    ctx.fillStyle = 'black';
                    ctx.fillRect(0, 0, 60, 40);
                    ctx.drawImage(drawBadge(40, 30), Math.min(tick, 5), tick < 5 ? 0 : ${y});
                    ctx.fillStyle = 'white';
                    if (tick === 9) ctx.fillRect(50, 34, 3, 2);
                };
                paint();
                return { view, advance: async () => { await Promise.resolve(); tick++; paint(); } };
            });
        `);
        write(0);
        const { status, output } = draw(['.vsnap/slide.ts']);
        expect(status).toBe(0);
        expect(output).toMatch(/sheet\.png .*1 picture\n +still/);
        expect(output).toMatch(/sheet-2\.png .*4 frames\n +the slide, 0 ms to 192 ms\n/);
        // The glitch is between the frames at 128 and 192 ms, and only the log shows it.
        expect(output).toMatch(/96-128 ms +0% +0\n +144 ms +0\.25% +6\.0 +6 in 50,34,3,2\n/);
        const frames = ['the-slide_0-ms.png', 'the-slide_128-ms.png', 'the-slide_192-ms.png', 'the-slide_64-ms.png'];
        expect(readdirSync(join(FOLDER, 'images', 'slide')).sort()).toEqual(['sheet-2.png', 'sheet.png', 'still.png', ...frames]);
        expect(pixelAt(readImage('slide', 'the-slide_64-ms.png'), 7, 20)).toEqual([0, 0, 0, 255]);
        expect(pixelAt(readImage('slide', 'the-slide_64-ms.png'), 8, 20)).toEqual(BADGE);

        write(1);
        const changed = draw(['.vsnap/slide.ts', '--beside', 'last']).output;
        expect(changed).toContain('unchanged   still\n            the slide: 0 ms; 64 ms\n');
        expect(changed).toContain('  128 ms: 64 pixels changed, in 9,4,32,23\n');
    });

    it('draws the moments that a filmstrip reaches, with each renderer, and fails if one never comes', () => {
        mkdirSync(FOLDER);
        writeFileSync(join(FOLDER, 'moments.ts'), `
            import { Graphics } from 'pixi.js';
            import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera } from 'three';
            import { pixiFilmstrip } from 'v-snap/pixi';
            import { threeFilmstrip } from 'v-snap/three';
            const size = { width: 60, height: 40 };
            pixiFilmstrip('a square', { ...size, maxMs: 500 }, () => {
                const view = new Graphics().rect(0, 0, 10, 10).fill('red');
                return { view, advance: (ms) => { view.x += ms / 16; }, moments: [
                    { label: 'at the start', atMs: 0 },
                    { label: 'halfway', when: () => view.x >= 25 },
                    { label: 'out of sight', when: () => view.x < 0 },
                ] };
            });
            threeFilmstrip('a box', { ...size, camera: () => { const c = new PerspectiveCamera(); c.position.z = 4; return c; }, frames: 2, everyMs: 16 }, () => {
                const view = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ color: 'red' }));
                return { view, advance: () => undefined };
            });
        `);
        const { status, output } = draw(['.vsnap/moments.ts']);
        expect(output).toMatch(/2 frames\n +a square\n +at the start, 0 ms\n +halfway, 400 ms\n/);
        expect(output).toContain("a square: couldn't be drawn in full\nError: The filmstrip reached 2 of its 3 moments, then waited for 'out of sight' until 500 ms.");
        expect(output).toMatch(/a box\nnote +still: every frame is the same/);
        expect(status).toBe(1);
        expect(pixelAt(readImage('moments', 'a-square_halfway.png'), 30, 5)).toEqual([255, 0, 0, 255]);
    });

    it('draws several files in one run, and ends with what went wrong and the images to open, without colours', () => {
        mkdirSync(FOLDER);
        const write = (name: string, body: string): void => writeFileSync(join(FOLDER, name), `
            import { canvasTest } from 'v-snap';
            import { drawBadge } from '../src/draw-badge';
            ${body}
        `);
        write('sizes.ts', "canvasTest('small', () => drawBadge(40, 30)); canvasTest('large', () => drawBadge(80, 60));");
        write('broken.ts', "canvasTest('whole', () => drawBadge(40, 30)); canvasTest('broken', () => { throw new Error('the badge is missing'); });");
        write('lost.ts', "import { nothing } from './nowhere'; canvasTest('lost', () => nothing);");
        const { status, output } = draw(['.vsnap/sizes.ts', '.vsnap/broken.ts', '.vsnap/lost.ts', 'src/visual-tests/badge.test.ts'], { FORCE_COLOR: '1' });
        expect(status).toBe(1);
        expect(stripVTControlCharacters(output)).toBe(output);
        // The command's own lines come before those that Vite printed to the error stream.
        const end = output.slice(output.indexOf('1 of 6 poses'));
        expect(end).toMatch(/^1 of 6 poses and 1 file couldn't be drawn, or not in full:\n {2}\.vsnap\/broken\.ts, broken: Error: the badge is missing\n/);
        expect(end).toContain('\n  Failed to resolve import "./nowhere"');
        expect(end).toMatch(/\nopen +\S+\/images\/sizes\/sheet\.png\n +\S+\/images\/broken\/whole\.png\n +\S+\/images\/src\/visual-tests\/badge\/sheet\.png\n/);
        expect(pixelAt(readImage('sizes', 'large.png'), 40, 30)).toEqual(BADGE);
    });

    it('refuses two files that would save their pictures in one folder', () => {
        mkdirSync(FOLDER);
        for (const name of ['lever.ts', 'lever.test.ts']) writeFileSync(join(FOLDER, name), '');
        const { status, output } = draw(['.vsnap/lever.ts', '.vsnap/lever.test.ts']);
        expect(output).toContain('would both save their pictures in');
        expect(status).toBe(1);
    });

    it('names the kept sets when it is asked for another', () => {
        const file = join('src', 'visual-tests', 'badge.test.ts');
        draw([file, '--keep', 'first']);
        const { status, output } = draw([file, '--beside', 'frist']);
        expect(output).toContain("This file's kept sets are first.");
        expect(status).toBe(1);
        expect(draw([file, '--keep', 'last']).output).toContain("--keep can't use the name 'last'");
    });

    it('says which configs it tried when none covers the file', () => {
        const outside = mkdtempSync(join(tmpdir(), 'vsnap-draw-'));
        try {
            const file = join(outside, 'lost.ts');
            writeFileSync(file, '');
            writeFileSync(join(outside, 'vite.config.mjs'), 'export default {};');
            const { status, output } = draw([file]);
            expect(output).toContain("couldn't find a config that covers");
            expect(output).toContain(join(outside, 'vite.config.mjs'));
            expect(status).toBe(1);
            expect(existsSync(join(outside, '.vsnap'))).toBe(false);
        }
        finally {
            rmSync(outside, { recursive: true, force: true });
        }
    });
});
