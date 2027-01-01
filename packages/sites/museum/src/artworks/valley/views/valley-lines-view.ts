import { Container, Graphics } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture } from '../../shared';
import type { DetailLevel, ValleyFlightModel } from '../models';
import { createValleyCamera, VIEW_REACH } from './create-valley-camera';
import { steerWithPointer } from './steer-with-pointer';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ValleyLinesViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag steers it. */
    readonly flight: ValleyFlightModel;
    /** How close together the lines are. */
    readonly detail: () => DetailLevel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the valley as glowing green lines, a net laid over the land. Nothing is solid, so you can see through one hill to the next. */
export function ValleyLinesView({ flight, detail, width, height }: ValleyLinesViewBindings): Container {
    const camera = createValleyCamera(flight);
    const from = new Float32Array(MOST_LINES * 2);
    const to = new Float32Array(MOST_LINES * 2);
    const light = new Float32Array(MOST_LINES);
    // The beam itself, and the glow that it leaves in the glass round it
    const layers = [{ thickness: height / 40, bright: 0.2 }, { thickness: height / 105, bright: 1 }].map(({ thickness, bright }) => {
        const lines = createLinesPicture({
            name: 'valley-lines', lineCount: MOST_LINES, spots: { aFrom: from, aTo: to }, facts: { aLight: light }, isLight: true, isSoft: true, hasRoundEnds: true,
            numbers: ['uThickness', 'uBright'], place: PLACE_LINE,
        });
        lines.setNumber('uThickness', thickness);
        lines.setNumber('uBright', bright);
        lines.apply();
        return lines;
    });
    const glass = new Graphics().rect(0, 0, width, height).fill(0x020a05);
    const view = new Container({ children: [glass, ...layers.map((lines) => lines.view)] });
    steerWithPointer(view, width, flight);

    // Every corner of the net that's in view, in the picture's own pixels, and how far away it is
    const cornerX = new Float32Array(MOST_ACROSS * MOST_ACROSS);
    const cornerY = new Float32Array(MOST_ACROSS * MOST_ACROSS);
    const cornerDepth = new Float32Array(MOST_ACROSS * MOST_ACROSS);
    const scale = height / 2 / VIEW_REACH;
    let lineCount = 0;

    setRefresh(view, () => {
        camera.aim();
        lineCount = 0;
        addNet();
        addSun();
        addInstruments();
        for (let i = 0; i < layers.length; i++) {
            layers[i].showLines(lineCount);
            layers[i].resend('aFrom');
            layers[i].resend('aTo');
            layers[i].resend('aLight');
        }
    });
    return view;

    function addNet(): void {
        const gap = GAPS[detail()];
        const across = 2 * Math.floor(REACH / gap) + 1;
        const firstX = (Math.round(flight.x / gap) - (across - 1) / 2) * gap;
        const firstZ = (Math.round(flight.z / gap) - (across - 1) / 2) * gap;
        for (let row = 0; row < across; row++) {
            for (let column = 0; column < across; column++) {
                const x = firstX + column * gap;
                const z = firstZ + row * gap;
                placeCorner(row * across + column, x - flight.x, Math.max(0, flight.land.heightAt(x, z)) - flight.y, z - flight.z);
            }
        }
        for (let row = 0; row < across; row++) {
            for (let column = 0; column < across; column++) {
                const corner = row * across + column;
                if (column < across - 1) addEdge(corner, corner + 1);
                if (row < across - 1) addEdge(corner, corner + across);
            }
        }
    }

    function placeCorner(corner: number, x: number, y: number, z: number): void {
        const { forward, right, up } = camera;
        const depth = x * forward[0] + y * forward[1] + z * forward[2];
        cornerDepth[corner] = depth;
        if (depth < NEAREST) return;
        cornerX[corner] = width / 2 + ((x * right[0] + y * right[1] + z * right[2]) / depth) * scale;
        cornerY[corner] = height / 2 - ((x * up[0] + y * up[1] + z * up[2]) / depth) * scale;
    }

    function addEdge(a: number, b: number): void {
        const depth = Math.min(cornerDepth[a], cornerDepth[b]);
        if (depth < NEAREST) return;
        // Dimmer with distance, down to nothing where the net ends
        const bright = 1 - Math.max(cornerDepth[a], cornerDepth[b]) / (REACH * 0.95);
        if (bright > 0) addLine(cornerX[a], cornerY[a], cornerX[b], cornerY[b], 0.22 + 0.78 * bright * bright);
    }

    /** Adds the sun, as a ring with twelve sides. */
    function addSun(): void {
        const { forward, right, up } = camera;
        const [x, y, z] = flight.sun;
        const depth = x * forward[0] + y * forward[1] + z * forward[2];
        if (depth < 0.1) return;
        const middleX = width / 2 + ((x * right[0] + y * right[1] + z * right[2]) / depth) * scale;
        const middleY = height / 2 - ((x * up[0] + y * up[1] + z * up[2]) / depth) * scale;
        const radius = height * 0.05;
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * 2 * Math.PI;
            const b = ((i + 1) / 12) * 2 * Math.PI;
            addLine(middleX + Math.cos(a) * radius, middleY + Math.sin(a) * radius, middleX + Math.cos(b) * radius, middleY + Math.sin(b) * radius, 0.8);
        }
    }

    /** Adds what the pilot steers by: a mark for the way ahead, a bar that stays level, and a scale of the height. */
    function addInstruments(): void {
        const middleX = width / 2;
        const middleY = height / 2;
        const size = height * 0.035;
        for (let side = -1; side <= 1; side += 2) {
            addLine(middleX + side * size, middleY, middleX + side * size * 2.4, middleY, 0.9);
            addLine(middleX + side * size, middleY, middleX, middleY + size, 0.9);
            const cos = Math.cos(flight.bank) * side;
            const sin = -Math.sin(flight.bank) * side;
            addLine(middleX + cos * size * 4, middleY + sin * size * 4, middleX + cos * size * 7, middleY + sin * size * 7, 0.6);
        }
        const scaleX = width * 0.94;
        const [top, bottom] = [height * 0.2, height * 0.8];
        for (let i = 0; i <= 10; i++) {
            const y = bottom + ((top - bottom) * i) / 10;
            addLine(scaleX, y, scaleX + width * (i % 5 === 0 ? 0.024 : 0.012), y, 0.5);
        }
        const markY = bottom + (top - bottom) * Math.min(1, flight.y / HEIGHT_ON_SCALE);
        addLine(scaleX - width * 0.008, markY, scaleX - width * 0.03, markY - height * 0.014, 0.9);
        addLine(scaleX - width * 0.008, markY, scaleX - width * 0.03, markY + height * 0.014, 0.9);
    }

    function addLine(fromX: number, fromY: number, toX: number, toY: number, bright: number): void {
        if (lineCount === MOST_LINES || Math.max(fromX, toX) < 0 || Math.min(fromX, toX) > width || Math.max(fromY, toY) < 0 || Math.min(fromY, toY) > height) return;
        from[lineCount * 2] = fromX;
        from[lineCount * 2 + 1] = fromY;
        to[lineCount * 2] = toX;
        to[lineCount * 2 + 1] = toY;
        light[lineCount] = bright;
        lineCount++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the net reaches, and how far apart its lines are, in the land's units. */
const REACH = 120;
const GAPS: Readonly<Record<DetailLevel, number>> = { low: 13, medium: 7, high: 4 };
const MOST_ACROSS = 2 * Math.floor(REACH / GAPS.high) + 1;
const MOST_LINES = 2 * MOST_ACROSS * MOST_ACROSS + 64;
/** Anything closer than this is behind the glass. */
const NEAREST = 1;
/** The height at the top of the scale. */
const HEIGHT_ON_SCALE = 60;

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = aFrom;
    to = aTo;
    width = uThickness;
    colour = vec4(mix(vec3(0.10, 1.0, 0.36), vec3(0.62, 1.0, 0.70), aLight * uBright * 0.6), aLight * uBright);
}
`;
