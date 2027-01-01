// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** What one channel plays on a row, in the tracker's notation, or '' for a row that changes nothing. */
export type WriteCell = (row: number) => string;

/**
 * Writes a pattern `rowCount` rows long, whose every channel follows a rule,
 * such as "a note on every third row". A rule is shorter than its rows, and
 * says why the notes are where they are.
 */
export function writePattern(rowCount: number, channels: readonly WriteCell[]): string {
    const rows: string[] = [];
    for (let row = 0; row < rowCount; row++) rows.push(`| ${channels.map((write) => write(row)).join(' | ')}`);
    return rows.join('\n');
}

/** Returns a rule for a channel that plays `cells`, each on the row that it's listed by. */
export function writeAt(cells: Readonly<Record<number, string>>): WriteCell {
    return (row) => cells[row] ?? '';
}

/** Returns a rule for a channel that plays on every row that `gap` divides, going round `notes`. `sound` is the instrument and the volume. */
export function writeEvery(gap: number, notes: readonly string[], sound: string): WriteCell {
    return (row) => (row % gap === 0 ? `${notes[(row / gap) % notes.length]} ${sound}` : '');
}
