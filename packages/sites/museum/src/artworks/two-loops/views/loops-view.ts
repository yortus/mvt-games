import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { type LoopIndex, type LoopsModel, NOTE_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LoopsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag turns a loop. */
    readonly model: LoopsModel;
    /** How wide and how high the picture is. */
    readonly size: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws each loop as a ring of twelve discs, a colour for each note, which
 * turns clockwise. A note sounds as its disc passes under the line at the
 * top. A thread joins each disc to its twin on the other ring, so the threads
 * twist as the two slip apart.
 */
export function LoopsView({ model, size }: LoopsViewBindings): Container {
    const middle = size / 2;
    const discs = RADII.map((_radius, loop) => model.tune.map((note) => drawDisc(note, (loop === 0 ? OUTER_DISC : INNER_DISC) * size)));
    const threads = new Graphics();
    const view = new Container({ children: [drawBackground(size), threads, ...discs.flat()] });
    view.cursor = 'pointer';
    let fromAngle = 0;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            model.heldLoop = Math.hypot(x - middle, y - middle) > ((RADII[0] + RADII[1]) / 2) * size ? 0 : 1;
            fromAngle = Math.atan2(y - middle, x - middle);
        },
        onMoved: (x, y) => {
            const angle = Math.atan2(y - middle, x - middle);
            // The short way round, across the place where the angle starts again
            const turned = Math.atan2(Math.sin(angle - fromAngle), Math.cos(angle - fromAngle));
            fromAngle = angle;
            model.turnBy((turned / ROUND) * NOTE_COUNT);
        },
        onReleased: () => { model.heldLoop = undefined; },
    });

    // Presentation state: how much each disc still shines from the last time it sounded, from 0 to 1
    const seenCounts = [...model.noteCounts];
    const shines = RADII.map(() => model.tune.map(() => 0));
    setUpdate(view, (deltaMs) => {
        const kept = Math.exp(-deltaMs / SHINE_MS);
        for (let loop: LoopIndex = 0; loop < shines.length; loop++) {
            for (let i = 0; i < NOTE_COUNT; i++) shines[loop][i] *= kept;
            if (model.noteCounts[loop] !== seenCounts[loop]) shines[loop][model.lastNotes[loop]] = 1;
            seenCounts[loop] = model.noteCounts[loop];
        }
    });
    setRefresh(view, () => {
        for (let loop = 0; loop < discs.length; loop++) {
            const isHeld = model.heldLoop === loop;
            for (let i = 0; i < NOTE_COUNT; i++) {
                const disc = discs[loop][i];
                const angle = ((model.places[loop] - i) / NOTE_COUNT) * ROUND - ROUND / 4;
                disc.position.set(middle + Math.cos(angle) * RADII[loop] * size, middle + Math.sin(angle) * RADII[loop] * size);
                disc.scale.set((isHeld ? 1.08 : 1) + 0.45 * shines[loop][i]);
                disc.alpha = 0.72 + 0.28 * shines[loop][i];
            }
        }
        threads.clear();
        for (let i = 0; i < NOTE_COUNT; i++) {
            const { x, y } = discs[0][i];
            threads.moveTo(x, y).lineTo(discs[1][i].x, discs[1][i].y);
        }
        threads.stroke({ color: 0xf3e9d8, width: 2, alpha: 0.34 });
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A whole turn. */
const ROUND = 2 * Math.PI;
/** How far out each loop is, and how big its discs are, as shares of the picture. */
const RADII: readonly number[] = [0.385, 0.215];
const OUTER_DISC = 0.040;
const INNER_DISC = 0.031;
const SHINE_MS = 260;
/** From the lowest notes of the tune's scale to the highest. */
const COLOURS: readonly number[] = [0x4d6cc3, 0x3f9ec4, 0x3fb39a, 0x86bf55, 0xe3c143, 0xef9340, 0xe5614e, 0xd6619f];
const LOWEST_NOTE = 57;
const HIGHEST_NOTE = 74;

function drawDisc(note: number, radius: number): Graphics {
    const share = (note - LOWEST_NOTE) / (HIGHEST_NOTE - LOWEST_NOTE);
    return new Graphics().circle(0, 0, radius).fill(COLOURS[Math.round(share * (COLOURS.length - 1))]).circle(0, 0, radius * 0.24).fill({ color: 0x1b1622, alpha: 0.55 });
}

function drawBackground(size: number): Graphics {
    const middle = size / 2;
    const background = new Graphics().rect(0, 0, size, size).fill(0x241d2e);
    background.circle(middle, middle, 0.475 * size).fill(0x2f2639);
    for (const radius of RADII) background.circle(middle, middle, radius * size).stroke({ color: 0xf3e9d8, width: 2, alpha: 0.16 });
    // The line at the top, where the notes sound
    background.moveTo(middle, 0.045 * size).lineTo(middle, 0.345 * size).stroke({ color: 0xf6d78b, width: 3, alpha: 0.9 });
    background.poly([middle - 11, 0.028 * size, middle + 11, 0.028 * size, middle, 0.062 * size]).fill(0xf6d78b);
    return background;
}
