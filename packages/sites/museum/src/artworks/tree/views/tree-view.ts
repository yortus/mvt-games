import { BufferImageSource, Container, Graphics, Mesh, MeshGeometry, Texture } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { BRANCH_COUNT, LEAF_COUNT, type TreeModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TreeViewBindings {
    /** A fixed value. The view reads nearly all of it. */
    readonly model: TreeModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the tree and its leaves as one mesh, on a hill, under a sky that changes with the time of year. */
export function TreeView({ model, width, height }: TreeViewBindings): Container {
    // Four corners for each branch, and then four for each leaf
    const positions = new Float32Array((BRANCH_COUNT + LEAF_COUNT) * 8);
    const uvs = new Float32Array(positions.length).fill(0.5);
    const indices = new Uint32Array((BRANCH_COUNT + LEAF_COUNT) * 6);
    for (let i = 0; i < BRANCH_COUNT + LEAF_COUNT; i++) {
        const corner = i * 4;
        indices.set([corner, corner + 1, corner + 2, corner, corner + 2, corner + 3], i * 6);
        if (i < BRANCH_COUNT) setShade(i, 0);
    }
    const geometry = new MeshGeometry({ positions, uvs, indices });
    const tree = new Mesh({ geometry, texture: SHADES });
    const treeHeight = height * 0.76;
    const foot = height * 0.88;
    tree.position.set(width / 2, foot);
    const sky = new Graphics().rect(0, 0, width, height).fill(0xffffff);
    const glow = drawGlow(new Graphics(), width, foot).rect(0, foot, width, height - foot).fill(0xffffff);
    const hill = new Graphics().moveTo(0, height).lineTo(0, foot + height * 0.05).quadraticCurveTo(width / 2, foot - height * 0.07, width, foot + height * 0.05).lineTo(width, height).fill(0xffffff);
    const view = new Container({ children: [sky, glow, hill, tree] });
    setRefresh(view, () => {
        const { yearProgress, branches, thicknesses, leaves, turns } = model;
        sky.tint = findColour(SKIES, yearProgress);
        glow.tint = findColour(HORIZONS, yearProgress);
        hill.tint = findColour(HILLS, yearProgress);
        tree.alpha = model.presence;
        for (let i = 0; i < BRANCH_COUNT; i++) {
            const at = i * 4;
            const x0 = branches[at] * treeHeight;
            const y0 = -branches[at + 1] * treeHeight;
            const x1 = branches[at + 2] * treeHeight;
            const y1 = -branches[at + 3] * treeHeight;
            const length = Math.hypot(x1 - x0, y1 - y0);
            // A branch that hasn't started is drawn as nothing at all
            const half = length < 0.01 ? 0 : Math.max(0.35, (thicknesses[i] * treeHeight) / 2) / length;
            const sideX = -(y1 - y0) * half;
            const sideY = (x1 - x0) * half;
            setCorners(i, x0 + sideX, y0 + sideY, x0 - sideX, y0 - sideY, x1 - sideX * TAPER, y1 - sideY * TAPER, x1 + sideX * TAPER, y1 + sideY * TAPER);
        }
        const leafLength = treeHeight * 0.03;
        for (let i = 0; i < LEAF_COUNT; i++) {
            const at = i * 4;
            const x = leaves[at] * treeHeight;
            const y = -leaves[at + 1] * treeHeight;
            const alongX = Math.cos(leaves[at + 2]) * leaves[at + 3] * leafLength;
            const alongY = -Math.sin(leaves[at + 2]) * leaves[at + 3] * leafLength;
            const middleX = x + alongX * 0.45;
            const middleY = y + alongY * 0.45;
            setCorners(
                BRANCH_COUNT + i,
                x, y, middleX - alongY * 0.32, middleY + alongX * 0.32, x + alongX, y + alongY, middleX + alongY * 0.32, middleY - alongX * 0.32,
            );
            // No two leaves side by side are quite the same colour
            const turn = Math.min(1, turns[i] + ((i * 7) % 11) * 0.012);
            setShade(BRANCH_COUNT + i, 1 + Math.round(turn * (LEAF_SHADES - 1)));
        }
        geometry.getBuffer('aPosition').update();
        geometry.getBuffer('aUV').update();
    });
    view.on('destroyed', () => geometry.destroy(true));
    return view;

    function setCorners(index: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): void {
        const at = index * 8;
        positions[at] = ax;
        positions[at + 1] = ay;
        positions[at + 2] = bx;
        positions[at + 3] = by;
        positions[at + 4] = cx;
        positions[at + 5] = cy;
        positions[at + 6] = dx;
        positions[at + 7] = dy;
    }

    function setShade(index: number, shade: number): void {
        const u = (shade + 0.5) / (LEAF_SHADES + 1);
        const at = index * 8;
        uvs[at] = u;
        uvs[at + 2] = u;
        uvs[at + 4] = u;
        uvs[at + 6] = u;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of its thickness a branch keeps at its far end. */
const TAPER = 0.7;
const BARK = 0x2a2530;
const LEAF_SHADES = 40;
/** A leaf's colours, from spring to when it falls. */
const LEAF_COLOURS = [0x86b34a, 0x3f8f4c, 0x9db83c, 0xf0c23c, 0xe67a2c, 0xb93329];
/** The colours at the start of spring, summer, autumn and winter: the sky's top, its horizon and the hill. */
const SKIES = [0x8fbfd6, 0x5f9fd0, 0xa88aa0, 0x7f8fa3];
const HORIZONS = [0xf4f3dc, 0xe2f1f5, 0xf8d3a0, 0xe4e8ec];
const HILLS = [0x7fa65a, 0x5d8c46, 0x94794a, 0xe9eef2];

/** The mesh's texture. Every tree shares it, and the page keeps it, since it's only a few pixels. */
const SHADES = createShades();

/** Creates the texture: a pixel for the bark, and then one for each shade of leaf. */
function createShades(): Texture {
    const colours = [BARK, ...Array.from({ length: LEAF_SHADES }, (_, i) => {
        const at = (i / (LEAF_SHADES - 1)) * (LEAF_COLOURS.length - 1);
        const from = Math.min(Math.floor(at), LEAF_COLOURS.length - 2);
        return mix(LEAF_COLOURS[from], LEAF_COLOURS[from + 1], at - from);
    })];
    const resource = new Uint8Array(colours.flatMap((colour) => [colour >> 16, (colour >> 8) & 0xff, colour & 0xff, 255]));
    return new Texture({ source: new BufferImageSource({ resource, width: colours.length, height: 1, scaleMode: 'nearest', alphaMode: 'no-premultiply-alpha' }) });
}

/** Draws a light that's strongest along the horizon, in white to be tinted. */
function drawGlow(glow: Graphics, width: number, horizon: number): Graphics {
    const bands = 60;
    for (let i = 0; i < bands; i++) glow.rect(0, (i * horizon) / bands, width, horizon / bands).fill({ color: 0xffffff, alpha: (i / (bands - 1)) ** 1.6 });
    return glow;
}

/** Returns the colour for this time of year. Each season keeps its own for a while, and then changes to the next. */
function findColour(colours: readonly number[], yearProgress: number): number {
    const at = yearProgress * colours.length;
    const season = Math.floor(at);
    const change = Math.max(0, (at - season - 0.5) * 2);
    return mix(colours[season], colours[(season + 1) % colours.length], change);
}

function mix(from: number, to: number, amount: number): number {
    const mixPart = (shift: number): number => Math.round(((from >> shift) & 0xff) * (1 - amount) + ((to >> shift) & 0xff) * amount) << shift;
    return mixPart(16) | mixPart(8) | mixPart(0);
}
