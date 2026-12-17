import { CANVAS_CALIBRATION, type CanvasCalibration } from './canvas-calibration';
import { describeDifference, hashPixels, isPass, openSession, toBase64, visualCommands } from './judge';
import { readWebglRenderer } from './shader-compiler';
import type { VisualEnvironment, VisualVerdict } from '../protocol';
import { isAllOne } from '../shared';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Checks that this machine is the reference environment, before any test
 * runs. First it checks the browser's facts. Then it draws a calibration set
 * of small images. Each one exercises one way that an image can differ
 * between machines. If anything differs beyond the tolerance, the run stops
 * with one error that says what differs. That is clearer than failing every
 * test for one reason that nobody can see. In `environment` mode, it writes
 * the facts and the calibration set's references instead. It runs once per
 * run.
 */
export async function checkCalibration(): Promise<void> {
    const session = await openSession({ isCalibration: true });
    if (session.isCalibrated) return;
    // Only Playwright's headless Chromium, which v-snap sets up, says
    // HeadlessChrome. A headed browser, as with --browser.headless=false, or
    // another browser draws differently, which no Playwright version fixes.
    if (!navigator.userAgent.includes('HeadlessChrome')) {
        const message = `The visual tests run in Playwright's headless Chromium, which v-snap sets up, but this page runs in another browser (${navigator.userAgent}), `
            + 'such as a headed one, with --browser.headless=false, or one that the config names. It would draw the images differently, so no actual image of a test was compared. '
            + 'Run the visual tests headless. To look at a view, open its actual image in .vitest/vsnap/, or the failed test in the Vitest UI.';
        await visualCommands.abortVisualRun(message);
        throw new Error(message);
    }
    const environment = await visualCommands.checkVisualEnvironment(readEnvironment());
    const problems = [...environment.problems];
    if (problems.length === 0) {
        for (const [name, draw] of Object.entries(CANVAS_CALIBRATION)) {
            const verdict = await judgeCalibration(name, draw, session.hashes[name]);
            if (!isPass(verdict)) {
                const detail = verdict.outcome === 'differs' ? describeDifference(verdict) : verdict.outcome;
                problems.push(`the calibration image '${name}' differs (${detail}), as ${verdict.diffFile ?? verdict.actualFile} shows`);
            }
        }
    }
    if (problems.length > 0) {
        const advice = environment.advice
            ?? 'v-snap draws with the browser of one Playwright version, so check that the project installs the Playwright version that v-snap\'s package.json names, and only one copy of it.';
        const message = `This machine is not the visual tests' reference environment. These checks failed: ${problems.join('; ')}. `
            + `No test's actual image was compared. ${advice}`;
        await visualCommands.abortVisualRun(message);
        throw new Error(message);
    }
    await visualCommands.recordVisualCalibration(Object.keys(CANVAS_CALIBRATION));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Draws a calibration image, and judges it against its expected hash. Only an image whose hash differs goes to Node. */
async function judgeCalibration(name: string, draw: CanvasCalibration, expectedHash: string | undefined): Promise<VisualVerdict> {
    const image = draw();
    // A blank image would hide a drawing that failed, such as a shader
    // that didn't compile on this machine
    if (isAllOne(image.pixels)) throw new Error(`The calibration image '${name}' is blank. Something it draws with failed on this machine.`);
    const hash = await hashPixels(image.width, image.height, image.pixels);
    if (hash === expectedHash) return { outcome: 'same', referenceFile: name };
    return visualCommands.judgeVisualMismatch({
        isCalibration: true, name, test: `calibration ${name}`,
        width: image.width, height: image.height, hash, pixels: toBase64(image.pixels),
    });
}

function readEnvironment(): VisualEnvironment {
    return {
        browser: /HeadlessChrome\/[\d.]+/.exec(navigator.userAgent)?.[0] ?? navigator.userAgent,
        webglRenderer: readWebglRenderer(),
        locale: Intl.DateTimeFormat().resolvedOptions().locale,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        devicePixelRatio,
    };
}
