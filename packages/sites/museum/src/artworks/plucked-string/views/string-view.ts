import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { FINGER_PLACES, POINT_COUNT, type StringModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface StringViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag pulls the string. */
    readonly model: StringModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the string between its two posts, and below it a bar for each harmonic, as strong as it sounds now. */
export function StringView({ model, width, height }: StringViewBindings): Container {
    const left = SIDE;
    const length = width - 2 * SIDE;
    const path = new Float32Array(2 * POINT_COUNT);
    const string = [{ thick: 9, shade: 1 }, { thick: 4.5, shade: 0 }].map(({ thick, shade }) => {
        const lines = createLinesPicture({
            name: 'plucked-string', lineCount: POINT_COUNT - 1, paths: { aPath: path }, hasRoundEnds: shade === 0, isGlossy: shade === 0, numbers: ['uThick', 'uShade'], place: PLACE_LINE,
        });
        lines.setNumber('uThick', thick);
        lines.setNumber('uShade', shade);
        lines.apply();
        return lines;
    });
    string[0].view.position.set(4, 9);
    const finger = drawFinger();
    const bars = Array.from({ length: BAR_COUNT }, (_, i) => drawBar(i, findBarX(i)));
    const hand = new Graphics().circle(0, 0, 10).fill({ color: RED, alpha: 0.9 }).circle(0, 0, 17).stroke({ color: RED, width: 2.5, alpha: 0.6 });
    const view = new Container({ children: [drawPaper(width, height), ...bars, string[0].view, drawPosts(width), string[1].view, finger, hand] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: pull, onMoved: pull, onReleased: model.pluck });

    setRefresh(view, () => {
        const { shape, strengths, held, fingerIndex } = model;
        for (let i = 0; i < POINT_COUNT; i++) {
            path[2 * i] = left + (i / (POINT_COUNT - 1)) * length;
            path[2 * i + 1] = STRING_Y + shape[i] * REACH;
        }
        for (let i = 0; i < string.length; i++) string[i].resend('aPath');
        for (let i = 0; i < BAR_COUNT; i++) bars[i].scale.y = Math.min(1, strengths[i] * BAR_GAIN);
        finger.visible = fingerIndex > 0;
        const fingerAt = 1 / FINGER_PLACES[fingerIndex];
        // It rests on the string, wherever that goes
        finger.position.set(left + fingerAt * length, STRING_Y + shape[Math.round(fingerAt * (POINT_COUNT - 1))] * REACH);
        hand.visible = held !== undefined;
        if (held !== undefined) hand.position.set(left + held.place * length, STRING_Y + held.aside * REACH);
    });
    return view;

    function pull(x: number, y: number): void {
        model.pull((x - left) / length, (y - STRING_Y) / REACH);
    }

    function findBarX(bar: number): number {
        return width / 2 + (bar - (BAR_COUNT - 1) / 2) * BAR_GAP;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the string's ends are from the picture's sides. */
const SIDE = 64;
const STRING_Y = 158;
/** How far aside the string can be pulled. */
const REACH = 118;
const BAR_COUNT = 12;
const BAR_GAP = 50;
const BAR_FOOT = 418;
const BAR_HEIGHT = 92;
const BAR_GAIN = 1.9;
const INK = 0x2b2a33;
const RED = 0xc8452f;

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = aPathFrom;
    to = aPathTo;
    width = uThick;
    colour = mix(vec4(0.71, 0.45, 0.16, 1.0), vec4(0.10, 0.10, 0.12, 0.16), uShade);
}
`;

function drawPaper(width: number, height: number): Graphics {
    const paper = new Graphics().rect(0, 0, width, height).fill(0xf0e8d8);
    const length = width - 2 * SIDE;
    // Where the string rests, and a mark at each place that a finger can be
    paper.moveTo(SIDE, STRING_Y).lineTo(width - SIDE, STRING_Y).stroke({ color: INK, width: 1.5, alpha: 0.18 });
    for (const parts of FINGER_PLACES) {
        if (parts > 1) paper.moveTo(SIDE + length / parts, STRING_Y - 9).lineTo(SIDE + length / parts, STRING_Y + 9).stroke({ color: INK, width: 2, alpha: 0.35 });
    }
    paper.moveTo(SIDE, BAR_FOOT).lineTo(width - SIDE, BAR_FOOT).stroke({ color: INK, width: 1.5, alpha: 0.35 });
    // Under each bar, the shape of its harmonic: one hump, then two, and so on
    for (let i = 0; i < BAR_COUNT; i++) {
        const middle = width / 2 + (i - (BAR_COUNT - 1) / 2) * BAR_GAP;
        for (const side of [-1, 1]) {
            for (let j = 0; j <= 48; j++) {
                const x = middle - 18 + (j / 48) * 36;
                const y = BAR_FOOT + 24 + side * 9 * Math.sin((j / 48) * Math.PI * (i + 1));
                if (j === 0) paper.moveTo(x, y);
                else paper.lineTo(x, y);
            }
            paper.stroke({ color: INK, width: 1.6, alpha: 0.6 });
        }
    }
    return paper;
}

function drawPosts(width: number): Graphics {
    const posts = new Graphics();
    for (const x of [SIDE, width - SIDE]) {
        posts.roundRect(x - 11, STRING_Y - 30, 22, 60, 5).fill(0x4a3426).roundRect(x - 11, STRING_Y - 30, 7, 60, 4).fill(0x6b4d38);
        posts.circle(x, STRING_Y, 5).fill(0xd9b36a);
    }
    return posts;
}

/** A fingertip, which rests on the string from above. */
function drawFinger(): Graphics {
    return new Graphics().roundRect(-15, -88, 30, 90, 15).fill(0xd99a78).stroke({ color: 0x8c5238, width: 2 })
        .roundRect(-9, -24, 18, 21, 8).fill(0xf1c9b2);
}

/** A bar at its full height, which stands on its foot, so that its scale sets how high it is. */
function drawBar(index: number, x: number): Graphics {
    const bar = new Graphics().rect(-15, -BAR_HEIGHT, 30, BAR_HEIGHT).fill(index % 2 === 0 ? 0x3d6e8f : 0xc98a2d);
    bar.position.set(x, BAR_FOOT);
    return bar;
}
