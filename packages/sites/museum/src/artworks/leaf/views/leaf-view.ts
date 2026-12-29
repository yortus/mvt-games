import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { LEAF_SHAPES, type LeafModel, MAX_VEINS } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LeafViewBindings {
    readonly model: Pick<LeafModel, 'starts' | 'ends' | 'flows' | 'reaches' | 'veinCount' | 'leafNumber' | 'shapeIndex' | 'autumn'>;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the leaf on pale paper, with the light behind it, and its veins on top. */
export function LeafView({ model, width, height }: LeafViewBindings): Container {
    const columns = Math.round(width / CELL);
    const rows = Math.round(height / CELL);
    const cells = new Uint8Array(columns * rows * 4);
    /** How far the leaf's edge is from its middle, at even steps along it. */
    const edge = new Float32Array(EDGE_POINTS + 1);
    const size = height * 0.83;
    const stalkY = height * 0.905;
    const blade = createShaderPicture({ name: 'leaf', width, height, numbers: ['uAutumn', 'uTree', 'uLeaf'], grid: { columns, rows, cells }, fragment: BLADE });
    const veins = createLinesPicture({
        name: 'leaf-veins', lineCount: MAX_VEINS, spots: { aStart: model.starts, aEnd: model.ends }, facts: { aFlow: model.flows }, hasRoundEnds: true,
        numbers: ['uSize', 'uAutumn'], pairs: ['uStalk'], place: PLACE_LINE,
    });
    veins.setNumber('uSize', size);
    veins.setPair('uStalk', width / 2, stalkY);
    const view = new Container({ children: [blade.view, veins.view] });
    let drawnLeaf = -1;
    let drawnVeins = 0;
    setRefresh(view, () => {
        const { leafNumber, veinCount, shapeIndex, autumn } = model;
        blade.setNumber('uAutumn', autumn);
        blade.setNumber('uTree', shapeIndex);
        blade.setNumber('uLeaf', leafNumber);
        blade.apply();
        veins.setNumber('uAutumn', autumn);
        veins.apply();
        if (leafNumber !== drawnLeaf) {
            drawnLeaf = leafNumber;
            drawnVeins = 0;
            layOutBlade();
        }
        if (veinCount === drawnVeins) return;
        for (let i = drawnVeins; i < veinCount; i++) markVein(i);
        drawnVeins = veinCount;
        blade.resendGrid();
        veins.showLines(veinCount);
        veins.resend('aStart');
        veins.resend('aEnd');
        veins.resend('aFlow');
    });
    return view;

    /** Writes how far each cell is inside the leaf, or outside it, into its first number. */
    function layOutBlade(): void {
        const { halfWidthAt } = LEAF_SHAPES[model.shapeIndex];
        for (let i = 0; i <= EDGE_POINTS; i++) edge[i] = halfWidthAt(i / EDGE_POINTS);
        for (let row = 0; row < rows; row++) {
            const y = (stalkY - (row + 0.5) * CELL) / size;
            const half = halfWidthAt(y);
            for (let column = 0; column < columns; column++) {
                const x = Math.abs(((column + 0.5) * CELL - width / 2) / size);
                const away = findEdge(x, y);
                const at = (row * columns + column) * 4;
                cells[at] = 127.5 + (127.5 * (x < half ? away : -away)) / EDGE_REACH;
                cells[at + 1] = 0;
            }
        }
    }

    /** How far a place is from the leaf's edge, up to `EDGE_REACH`. */
    function findEdge(x: number, y: number): number {
        let nearest = EDGE_REACH * EDGE_REACH;
        const from = Math.max(0, Math.ceil((y - EDGE_REACH) * EDGE_POINTS));
        const to = Math.min(EDGE_POINTS, Math.floor((y + EDGE_REACH) * EDGE_POINTS));
        for (let i = from; i <= to; i++) {
            const dx = x - edge[i];
            const dy = y - i / EDGE_POINTS;
            nearest = Math.min(nearest, dx * dx + dy * dy);
        }
        return Math.sqrt(nearest);
    }

    /** Writes how near a piece of vein is into the second number of the cells round it. */
    function markVein(i: number): void {
        const reach = (model.reaches[i] * size) / CELL;
        const middleX = (width / 2 + model.ends[i * 2] * size) / CELL - 0.5;
        const middleY = (stalkY - model.ends[i * 2 + 1] * size) / CELL - 0.5;
        for (let row = Math.max(0, Math.ceil(middleY - reach)); row <= Math.min(rows - 1, middleY + reach); row++) {
            for (let column = Math.max(0, Math.ceil(middleX - reach)); column <= Math.min(columns - 1, middleX + reach); column++) {
                const at = (row * columns + column) * 4 + 1;
                const near = (255 * (reach - Math.hypot(column - middleX, row - middleY)) * CELL) / (size * GREEN_REACH);
                if (near > cells[at]) cells[at] = near;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How big a cell is, in the picture's pixels. */
const CELL = 4;
/** How far from its edge the leaf's cells tell one distance from another, as a share of its length. */
const EDGE_REACH = 0.08;
const GREEN_REACH = 0.05;
const EDGE_POINTS = 240;

const BLADE = `
float speck(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float cloud(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = fract(at);
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(speck(cell), speck(cell + vec2(1.0, 0.0)), part.x), mix(speck(cell + vec2(0.0, 1.0)), speck(cell + 1.0), part.x), part.y);
}

vec3 paint(vec2 at) {
    vec3 paper = vec3(0.955, 0.940, 0.895) * (0.985 + 0.02 * cloud(at * 140.0));
    paper *= 1.0 - 0.10 * dot(at - 0.5, at - 0.5) * 2.0;
    // The leaf's shadow on it
    float shadow = readGrid(at - vec2(0.018, 0.016)).r;
    paper *= 1.0 - 0.26 * smoothstep(0.28, 0.62, shadow);
    vec4 cell = readGrid(at);
    float pixel = max(fwidth(cell.r), 1e-4);
    float inside = clamp((cell.r - 0.5) / pixel + 0.5, 0.0, 1.0);
    if (inside <= 0.0) return paper;
    float edge = clamp((cell.r - 0.5) * 2.0, 0.0, 1.0);
    float mottle = 0.65 * cloud(at * 7.0 + uLeaf * 3.0) + 0.35 * cloud(at * 26.0 + uLeaf);
    vec3 green = mix(vec3(0.24, 0.47, 0.12), vec3(0.47, 0.66, 0.20), 0.55 * mottle + 0.45 * smoothstep(1.0, 0.0, at.y));
    // Each tree turns to colours of its own
    vec3 first = uTree < 0.5 ? vec3(0.95, 0.72, 0.16) : uTree < 1.5 ? vec3(0.86, 0.58, 0.18) : vec3(1.0, 0.83, 0.18);
    vec3 last = uTree < 0.5 ? vec3(0.78, 0.33, 0.08) : uTree < 1.5 ? vec3(0.60, 0.22, 0.08) : vec3(0.95, 0.52, 0.08);
    // The edge goes first, and the places beside the veins go last
    float holds = 0.62 * cell.g + 0.22 * edge + 0.26 * mottle;
    float turned = smoothstep(holds - 0.10, holds + 0.06, uAutumn * 1.25 - 0.08);
    float older = smoothstep(holds + 0.25, holds + 0.85, uAutumn * 1.5 - 0.05);
    vec3 colour = mix(green, mix(first, last, older), turned);
    colour *= 0.90 + 0.16 * mottle;
    colour = mix(colour, colour * vec3(0.72, 0.66, 0.60), smoothstep(0.16, 0.0, edge) * (0.35 + 0.5 * uAutumn));
    return mix(paper, colour, inside);
}
`;

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = uStalk + aStart * vec2(uSize, -uSize);
    to = uStalk + aEnd * vec2(uSize, -uSize);
    // A vein is as thick as it needs to be for everything past it
    width = 0.55 + 0.135 * sqrt(aFlow);
    float isWide = smoothstep(1.0, 4.0, width);
    vec3 fresh = mix(vec3(0.66, 0.80, 0.36), vec3(0.86, 0.92, 0.62), isWide);
    vec3 dry = mix(vec3(0.62, 0.34, 0.12), vec3(0.90, 0.72, 0.42), isWide);
    colour = vec4(mix(fresh, dry, smoothstep(0.35, 1.0, uAutumn)), mix(0.72, 1.0, isWide));
    // The stalk is a little redder, and as thick as the middle vein
    if (aEnd.y < 0.0) colour.rgb = mix(colour.rgb, vec3(0.62, 0.50, 0.28), 0.6);
}
`;
