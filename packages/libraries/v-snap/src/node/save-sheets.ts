import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePngQuickly, type RgbaImage } from './png.ts';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Matches the file names of sheets. */
export const SHEET_FILE = /^sheet(-\d+)?\.png$/i;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Saves sheets in a folder, in place of any that are there, and returns their paths. The folder's other files stay. */
export function saveSheets(dir: string, sheets: readonly RgbaImage[]): string[] {
    if (existsSync(dir)) {
        for (const name of readdirSync(dir)) if (SHEET_FILE.test(name)) rmSync(join(dir, name));
    }
    if (sheets.length > 0) mkdirSync(dir, { recursive: true });
    return sheets.map((sheet, i) => {
        const file = join(dir, toSheetName(i));
        writeFileSync(file, encodePngQuickly(sheet));
        return file;
    });
}

/** Returns the file name of a sheet, by its position. */
export function toSheetName(index: number): string {
    return index === 0 ? 'sheet.png' : `sheet-${index + 1}.png`;
}
