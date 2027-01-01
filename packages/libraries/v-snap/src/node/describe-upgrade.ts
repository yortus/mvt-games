import { relative } from 'node:path';
import { type ImageChange, MAX_IMAGES_ON_SHEETS } from './compare-changes.ts';
import type { BrowserUpgrade, FinishedUpgrade, RepairedReferences, UpgradeFailure } from './upgrade-browser.ts';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns the text that the `v-snap upgrade-browser` command prints, with paths relative to the folder that it ran in. */
export function describeUpgrade(upgrade: BrowserUpgrade, folder: string): string {
    switch (upgrade.outcome) {
        case 'stopped': {
            const chrome = `Chrome ${upgrade.versions.join(' and ')}`;
            const reason = upgrade.stage === 'current'
                ? `The project has to pass its visual tests in its current browser, ${chrome}, before it can move to a newer one. Otherwise, you couldn't tell what the new browser changed. Fix these first, then run the command again.`
                : `Every image matches in the project's current browser, but these fail in the new one, ${chrome}.`;
            return [...describeFailures(upgrade.failures, folder), '', reason, "v-snap hasn't changed any references."].join('\n');
        }
        case 'current':
            return `${upgrade.imageCount === 1 ? 'The 1 image matches its reference' : `All ${upgrade.imageCount} images match their references`} in Chrome ${upgrade.version}, the newest browser that this version of v-snap can draw with, so the project is up to date.`;
        case 'upgraded':
            return describeFinished(upgrade, folder);
        case 'repaired':
            return describeRepaired(upgrade, folder);
    }
}

/** Returns whether the command left something to fix, which makes it exit with an error. */
export function needsFixes(upgrade: BrowserUpgrade): boolean {
    return upgrade.outcome === 'stopped' || (upgrade.outcome === 'repaired' && upgrade.failures.length > 0);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The most changed images, and the most failures, that the report lists. */
const MAX_LISTED = 20;

function describeFinished(upgrade: FinishedUpgrade, folder: string): string {
    const { from, to, changes, identicalCount } = upgrade;
    const total = identicalCount + changes.length;
    const files = upgrade.browserFiles.map((file) => toPath(file, folder)).join(' and ');
    const lines = [
        `Chrome ${from.join(' and ')} -> ${to}`,
        '',
        total === 1
            ? `The image matches its reference in Chrome ${from.join(' and ')}, so any change comes from the browser, and not from your code.`
            : `All ${total} images match their references in Chrome ${from.join(' and ')}, so any change below comes from the browser, and not from your code.`,
        '',
        `  ${identicalCount} identical`,
        `  ${changes.length} changed`,
    ];
    if (changes.length > 0) lines.push('', ...describeChanges(changes, upgrade.sheets, folder));
    if (upgrade.skipped.length > 0) {
        lines.push('', "These tests are skipped, so their references haven't been checked. If one fails once it runs again, run this command again:");
        lines.push(...limitLines(upgrade.skipped.map((name) => `  ${name}`)));
    }
    lines.push('', changes.length > 0 ? `Look at the changed images, then commit them with ${files}, in a commit of their own.` : `Commit ${files}, which names the new browser.`);
    for (const file of upgrade.outerBrowserFiles) {
        lines.push(`${toPath(file, folder)} may be shared with projects that this config doesn't cover. If so, run the command in each of them too.`);
    }
    return lines.join('\n');
}

function describeRepaired(upgrade: RepairedReferences, folder: string): string {
    const { changes, failures } = upgrade;
    const lines: string[] = [];
    if (changes.length > 0) {
        lines.push(changes.length === 1
            ? 'v-snap updated 1 reference. Its image still matches in the browser that drew it, so the browser changed it, and not your code.'
            : `v-snap updated ${changes.length} references. Their images still match in the browser that drew them, so the browser changed them, and not your code.`);
        lines.push('', ...describeChanges(changes, upgrade.sheets, folder), '', 'Look at the changed images, then commit them.');
    }
    if (failures.length > 0) {
        if (lines.length > 0) lines.push('');
        lines.push("These tests still fail. The browser isn't the cause, since they fail in the browser that drew their references too:", '', ...describeFailures(failures, folder));
    }
    if (upgrade.next !== undefined) lines.push('', `Once that is done, run the command again to move the project to Chrome ${upgrade.next}.`);
    return lines.join('\n');
}

function describeChanges(changes: readonly ImageChange[], sheets: readonly string[], folder: string): string[] {
    const lines = changes.map(({ reference, pixels }) => {
        if (pixels === undefined) return `  ${toPath(reference, folder)}: a new size`;
        const { count, maxDelta, rect } = pixels;
        return `  ${toPath(reference, folder)}: ${count} ${count === 1 ? 'pixel' : 'pixels'}, by up to ${maxDelta} of 255, in the ${rect.width}x${rect.height} pixels at (${rect.x}, ${rect.y})`;
    });
    const isPartial = changes.length > MAX_IMAGES_ON_SHEETS;
    return [
        changes.length === 1 ? 'The change:' : 'The changes, largest first:',
        ...limitLines(lines),
        '',
        `Before and after${isPartial ? `, for the ${MAX_IMAGES_ON_SHEETS} largest` : ''}:`,
        ...sheets.map((sheet) => `  ${toPath(sheet, folder)}`),
    ];
}

function describeFailures(failures: readonly UpgradeFailure[], folder: string): string[] {
    const shown = failures.slice(0, MAX_LISTED).flatMap(({ file, test, error }) => {
        const name = file === undefined ? [] : [`${toPath(file, folder)} > ${test}`];
        return ['', ...name, ...error.split('\n').map((line) => (file === undefined ? line : `  ${line}`))];
    });
    if (failures.length > MAX_LISTED) shown.push('', `And ${failures.length - MAX_LISTED} more.`);
    return shown.slice(1);
}

function limitLines(lines: readonly string[]): string[] {
    return lines.length <= MAX_LISTED ? [...lines] : [...lines.slice(0, MAX_LISTED), `  and ${lines.length - MAX_LISTED} more`];
}

/** Returns a path relative to a folder, with forward slashes. */
function toPath(file: string, folder: string): string {
    return relative(folder, file).replaceAll('\\', '/');
}
