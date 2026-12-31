import { toImageName } from '../image-name';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A moment for a filmstrip to draw: the first tick at or after a time, or the first on which a condition holds. */
export type FilmstripMoment =
    | { readonly label: string; readonly atMs: number }
    | { readonly label: string; readonly when: () => boolean };

/** The frames that a filmstrip has still to draw, in order. */
export interface FrameQueue {
    /** How many frames there are in all. */
    readonly count: number;
    /** Takes the frames that are due at a time out of the queue, and returns them. */
    readonly takeDue: (ms: number) => readonly Frame[];
    readonly isDone: () => boolean;
    /** Throws if a time is past the longest that the filmstrip may wait, and names the moment that it's waiting for. */
    readonly checkTime: (ms: number) => void;
}

export interface Frame {
    /** What the frame's file is named for, as an image name. No two frames of a filmstrip share one. */
    readonly name: string;
    /** What the sheet calls the frame: its time, with the moment's label if it has one. */
    readonly label: string;
    /** Whether the frame is of a chosen moment, whose label says what it shows. */
    readonly isMoment: boolean;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** A filmstrip's options, and its pose's moments. A pose's file runs without a type check, so `createFrameQueue` checks them. */
export interface FrameQueueOptions {
    readonly frames: number | undefined;
    readonly everyMs: number | undefined;
    readonly tickMs: number;
    readonly maxMs: number;
    readonly moments: readonly FilmstripMoment[] | undefined;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the queue of a filmstrip's frames, and throws if its options don't say which to draw. */
export function createFrameQueue(options: FrameQueueOptions): FrameQueue {
    const { frames, everyMs, tickMs, maxMs, moments } = options;
    if (!(tickMs >= 1)) throw new Error(`A filmstrip's tickMs is at least 1, but this one is ${tickMs}.`);
    if (moments !== undefined) {
        if (frames !== undefined || everyMs !== undefined) throw new Error('A filmstrip has either the frames and everyMs options, or the moments that its pose returns, but this one has both.');
        checkMoments(moments);
        let next = 0;
        return {
            count: moments.length,
            takeDue(ms) {
                const due: Frame[] = [];
                while (next < moments.length && isDue(moments[next], ms)) {
                    const { label } = moments[next++];
                    due.push({ name: toImageName(label), label: `${label}, ${formatMs(ms)}`, isMoment: true });
                }
                return due;
            },
            isDone: () => next === moments.length,
            checkTime(ms) {
                if (ms <= maxMs) return;
                throw new Error(`The filmstrip reached ${next} of its ${moments.length} moments, then waited for '${moments[next].label}' until ${formatMs(maxMs)}. If it needs longer, set the maxMs option.`);
            },
        };
    }
    if (frames === undefined || everyMs === undefined) throw new Error('A filmstrip needs the frames and everyMs options, such as { frames: 12, everyMs: 64 }, or a pose that returns moments.');
    if (!Number.isInteger(frames) || frames < 1) throw new Error(`A filmstrip's frames option is a whole number, and at least 1, but this one is ${frames}.`);
    if (!(everyMs >= tickMs)) throw new Error(`A filmstrip can't draw a frame every ${everyMs} ms, since its ticks are ${tickMs} ms. Set a longer everyMs, or a shorter tickMs.`);
    let next = 0;
    return {
        count: frames,
        takeDue(ms) {
            if (next === frames || ms < next * everyMs - ROUNDING_MS) return [];
            next++;
            return [{ name: formatMs(ms).replace(' ', '-'), label: formatMs(ms), isMoment: false }];
        },
        isDone: () => next === frames,
        checkTime: () => undefined,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** More than a time in milliseconds can be out by, when a tick isn't a whole number of them. */
const ROUNDING_MS = 1e-6;

function isDue(moment: FilmstripMoment, ms: number): boolean {
    return 'when' in moment ? moment.when() : ms >= moment.atMs - ROUNDING_MS;
}

function formatMs(ms: number): string {
    return `${Math.round(ms)} ms`;
}

function checkMoments(moments: readonly FilmstripMoment[]): void {
    if (moments.length === 0) throw new Error("The filmstrip's pose returns an empty list of moments. List at least one.");
    const names = new Set<string>();
    for (const moment of moments) {
        const isTimed = 'when' in moment ? typeof moment.when === 'function' : typeof moment.atMs === 'number';
        if (typeof moment.label !== 'string' || !isTimed) throw new Error("Each of a filmstrip's moments has a label, and either atMs, a time, or when, a function that returns whether the moment has come.");
        // As file names are on macOS and Windows, which ignore case.
        const name = toImageName(moment.label).toLowerCase();
        if (names.has(name)) throw new Error(`Two of the filmstrip's moments are called '${moment.label}', or nearly so. Give each a label of its own, since it names the frame's file.`);
        names.add(name);
    }
}
