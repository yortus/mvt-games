import type { VisualTick } from '../protocol.ts';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The most rows that a log prints. A longer one prints only the ticks that changed back the most. */
export const MAX_LOG_ROWS = 100;

/** How many rows a log prints if it's too long to print in full. */
export const SHORT_LOG_ROWS = 20;

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns a filmstrip's change log as rows of text, under a row of headings.
 * Ticks in a row that changed nothing share one. If most ticks changed much
 * of the image, a last row says that the log is a poor guide to it.
 */
export function describeChangeLog(ticks: readonly VisualTick[]): string[] {
    if (ticks.length === 0) return [];
    const rows: { readonly cells: readonly string[]; readonly changedBack: number }[] = [];
    for (let i = 0; i < ticks.length; i++) {
        const tick = ticks[i];
        if (tick.share > 0) {
            rows.push({ cells: [`${Math.round(tick.ms)} ms`, formatShare(tick.share), formatAmount(tick.amount), formatChangedBack(tick.changedBack)], changedBack: tick.changedBack?.count ?? 0 });
            continue;
        }
        const from = i;
        while (i + 1 < ticks.length && ticks[i + 1].share === 0) i++;
        const first = Math.round(tick.ms);
        rows.push({ cells: [from === i ? `${first} ms` : `${first}-${Math.round(ticks[i].ms)} ms`, '0%', '0', ''], changedBack: 0 });
    }
    const isShort = rows.length <= MAX_LOG_ROWS;
    const shown = isShort ? rows : keepLargest(rows);
    const table = [HEADINGS, ...shown.map((row) => row.cells)];
    const widths = HEADINGS.map((_, col) => Math.max(...table.map((cells) => cells[col].length)));
    const lines = table.map((cells) => cells.map((cell, col) => cell.padEnd(widths[col] + 3)).join('').trimEnd());
    if (!isShort) lines.push(`These are the ${shown.length} ticks of ${ticks.length} that changed back the most. For every tick, draw a shorter filmstrip.`);
    if (ticks.filter((tick) => tick.share > BUSY_SHARE).length > ticks.length / 2) {
        lines.push('Most ticks changed more than a tenth of the image, which can hide a glitch. If the camera moves, hold it still, or draw a smaller part.');
    }
    return lines;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const HEADINGS = ['tick', 'changed', 'amount', 'changed back'];

/** The share of an image that a tick changes when much of the view moves at once, as when the camera does. */
const BUSY_SHARE = 0.1;

/** Returns the rows that changed back the most, in their own order. */
function keepLargest<T extends { readonly changedBack: number }>(rows: readonly T[]): T[] {
    const largest = new Set([...rows].sort((a, b) => b.changedBack - a.changedBack).slice(0, SHORT_LOG_ROWS));
    return rows.filter((row) => largest.has(row));
}

function formatShare(share: number): string {
    return share < 0.0001 ? '<0.01%' : `${(share * 100).toFixed(2)}%`;
}

function formatAmount(amount: number): string {
    return amount < 10 ? amount.toFixed(1) : `${Math.round(amount)}`;
}

/** Returns the pixels that changed for one tick alone, with their rectangle, in the form that `--crop` takes. */
function formatChangedBack(changedBack: VisualTick['changedBack']): string {
    if (changedBack === undefined) return '';
    const { count, rect } = changedBack;
    return rect === undefined ? '0' : `${count} in ${rect.x},${rect.y},${rect.width},${rect.height}`;
}
