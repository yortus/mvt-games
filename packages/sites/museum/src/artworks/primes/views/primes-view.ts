import { BitmapText, Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import { NUMBER_COUNT, type PrimesModel, SQUARE_SIDE } from '../models';
import { describeNumber } from './describe-number';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PrimesViewBindings {
    /** A fixed value. The view reads nearly all of it, and a press picks a number. */
    readonly model: PrimesModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws a bright dot for every prime, and a faint one for every other number, with a line of words underneath. */
export function PrimesView({ model, width, height }: PrimesViewBindings): Container {
    const middle = width / 2;
    /** Returns how far apart the numbers are in the picture. It moves back as the count goes on, so that what's been counted always fills it. */
    const findSpacing = (): number => (width * 0.95) / Math.min(SQUARE_SIDE, Math.max(FEWEST_ACROSS, 2 * model.reach + 1));
    const dots = createLinesPicture({
        name: 'primes',
        lineCount: NUMBER_COUNT,
        spots: { aSquare: model.squareSpots, aRound: model.roundSpots },
        facts: { aPrime: model.primeFlags },
        hasRoundEnds: true,
        numbers: ['uSpacing', 'uMiddle', 'uRoundness', 'uCounted'],
        place: PLACE_DOT,
    });
    dots.setNumber('uMiddle', middle);
    const ground = new Graphics().rect(0, 0, width, height).fill(0x0b2027);
    const ring = new Graphics().circle(0, 0, 8).stroke({ color: 0xff8a5c, width: 2 });
    const caption = new BitmapText({ anchor: 0.5, x: middle, y: height - (height - width) * 0.55, style: { fontFamily: 'Georgia, serif', fontSize: 24, fill: 0xf4e9d0 } });
    const view = new Container({ children: [ground, dots.view, ring, caption] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x, y) => model.pickAt((x - middle) / findSpacing(), (y - middle) / findSpacing()) });
    let drawnVersion = model.version;
    setRefresh(view, () => {
        const { version, counted, roundness, picked, firstNumber, squareSpots, roundSpots } = model;
        if (version !== drawnVersion) {
            drawnVersion = version;
            dots.resend('aPrime');
        }
        const spacing = findSpacing();
        dots.showLines(counted);
        dots.setNumber('uSpacing', spacing);
        dots.setNumber('uRoundness', roundness);
        dots.setNumber('uCounted', counted);
        dots.apply();
        ring.visible = picked !== undefined;
        if (picked === undefined) {
            const last = (firstNumber + counted - 1).toLocaleString('en');
            caption.text = `${firstNumber} to ${last}: ${model.primesCounted.toLocaleString('en')} ${model.primesCounted === 1 ? 'prime' : 'primes'}`;
            return;
        }
        ring.position.set(
            middle + spacing * (squareSpots[picked * 2] * (1 - roundness) + roundSpots[picked * 2] * roundness),
            middle + spacing * (squareSpots[picked * 2 + 1] * (1 - roundness) + roundSpots[picked * 2 + 1] * roundness),
        );
        caption.text = describeNumber(firstNumber + picked);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many numbers there's room for across the picture at first. */
const FEWEST_ACROSS = 11;

const PLACE_DOT = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = uMiddle + uSpacing * mix(aSquare, aRound, uRoundness);
    to = from;
    // The last few to be counted are brighter, so you can see where it's got to
    float fresh = uCounted > ${NUMBER_COUNT - 1}.5 ? 0.0 : exp(-(uCounted - 1.0 - line) / (6.0 + 0.02 * uCounted));
    bool isPrime = aPrime > 0.5;
    width = uSpacing * (isPrime ? 0.86 : 0.24 + 0.4 * fresh);
    vec3 light = mix(vec3(1.0, 0.91, 0.70), vec3(1.0, 0.66, 0.42), sqrt(line / ${NUMBER_COUNT}.0));
    colour = isPrime ? vec4(mix(light, vec3(1.0), fresh), 1.0) : vec4(0.42, 0.66, 0.68, 0.5 + 0.5 * fresh);
}
`;
