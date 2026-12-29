import type { Random } from '@mvtjs/game-kit/random';
import type { Season } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A valley with a river, a cottage and trees, as the painter sees it. It's 1.5 wide and 1 high, with y going down. */
export interface Valley {
    /** Looks at one place, and fills in what's there. */
    readonly look: (x: number, y: number, glimpse: Glimpse) => void;
}

/** What the painter sees at one place. */
export interface Glimpse {
    red: number;
    green: number;
    blue: number;
    /** Which way a brush would go there, in radians. */
    angle: number;
    /** How much the angle of each stroke may differ, in radians either way. */
    looseness: number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ValleyOptions {
    readonly season: Season;
    /** Chooses where the hills, the river, the cottage and the trees are. */
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createValley({ season, random }: ValleyOptions): Valley {
    const farPhase = random.between(0, 6);
    const nearPhase = random.between(0, 6);
    const cloudPhase = random.between(0, 20);
    const bendPhase = random.between(-0.4, 0.5);
    const cottageX = random.between(1.02, 1.14);
    const cottageY = 0.60;
    const trees: readonly Tree[] = [
        // The big one at the front, the ones by the water, and a row on the hill
        createTree(random, random.between(0.24, 0.34), 0.84, 0.46, 0.205),
        createTree(random, cottageX + random.between(0.26, 0.31), 0.655, 0.155, 0.088),
        createTree(random, cottageX - 0.10, 0.605, 0.075, 0.046),
        createTree(random, random.between(0.50, 0.56), 0.585, 0.060, 0.036),
        ...Array.from({ length: 5 }, (_, i) => createTree(random, 0.02 + 0.045 * i, findNearHill(0.02 + 0.045 * i) + 0.02, 0.050, 0.021)),
    ];

    return { look };

    function look(x: number, y: number, glimpse: Glimpse): void {
        const farHill = 0.40 - 0.045 * Math.sin(2.3 * x + farPhase) - 0.022 * Math.sin(5.1 * x + 2 * farPhase);
        const nearHill = findNearHill(x);
        if (y < farHill) lookAtSky(x, y, glimpse);
        else if (y < nearHill) {
            // Air pales the hills toward their feet
            setColour(glimpse, season.farHills, season.skyLow, 0.45 * ((y - farHill) / Math.max(0.02, nearHill - farHill)), 1);
            glimpse.angle = -0.25 * Math.cos(2.3 * x + farPhase);
            glimpse.looseness = 0.25;
        }
        else lookAtGround(x, y, nearHill, glimpse);
        lookAtCottage(x, y, glimpse);
        for (let i = trees.length - 1; i >= 0; i--) lookAtTree(trees[i], x, y, glimpse);
    }

    function findNearHill(x: number): number {
        return 0.505 - 0.040 * Math.sin(1.9 * x + nearPhase) - 0.012 * Math.sin(6.3 * x + nearPhase);
    }

    function lookAtSky(x: number, y: number, glimpse: Glimpse): void {
        const billow = blend(x * 2.6 + cloudPhase, y * 6.5) * 0.65 + blend(x * 6 + cloudPhase, y * 13) * 0.35;
        const cloud = smooth((billow - 0.44) / 0.10) * smooth((y - 0.02) / 0.08);
        const low = smooth(y / 0.42);
        setColour(glimpse, season.skyHigh, season.skyLow, low, 1);
        // The clouds' undersides are in shade
        const under = blend(x * 2.6 + cloudPhase, (y + 0.035) * 6.5) < billow - 0.06 ? 0.87 : 1;
        mixColour(glimpse, season.cloud, cloud * 0.92, under);
        glimpse.angle = -0.18 + 0.7 * (billow - 0.5);
        glimpse.looseness = 0.35;
    }

    function lookAtGround(x: number, y: number, nearHill: number, glimpse: Glimpse): void {
        const depth = (y - nearHill) / (1 - nearHill);
        const near = Math.max(0, (y - 0.52) / 0.48);
        const middle = 0.70 + 0.17 * Math.sin(near * 4.4 + bendPhase) - 0.16 * near;
        const half = 0.006 + 0.17 * near ** 1.55;
        const off = Math.abs(x - middle);
        if (y > 0.525 && off < half) {
            // Water shows the sky upside down, a little darker, with the banks along its edges
            const ripple = blend(x * 5, y * 55);
            setColour(glimpse, season.skyLow, season.skyHigh, smooth(near * 1.5), 0.93 + 0.12 * (ripple - 0.5));
            mixColour(glimpse, season.leafDark, 0.55 * smooth((off / half - 0.62) / 0.38), 0.8);
            glimpse.angle = 0;
            glimpse.looseness = 0.10;
            return;
        }
        if (depth < 0.40) {
            // Fields lie across the hill, with hedges between them
            const across = x * 4.2 + 1.4 * Math.sin(depth * 7 + nearPhase);
            const down = depth * 9 + 0.6 * Math.sin(x * 3);
            const field = (Math.floor(across) * 3 + Math.floor(down) * 5) & 3;
            setColour(glimpse, season.fields[field], season.nearHills, 0.55 - depth, 0.96 + 0.10 * blend(x * 30, y * 60));
            const hedge = Math.min(Math.min(across - Math.floor(across), Math.ceil(across) - across) / 4.2, Math.min(down - Math.floor(down), Math.ceil(down) - down) / 18);
            if (hedge < 0.004 + 0.006 * depth) mixColour(glimpse, season.leafDark, 0.7, 0.9);
            glimpse.angle = -0.12 * Math.cos(1.9 * x + nearPhase);
            glimpse.looseness = 0.12;
            return;
        }
        // The grass at the front is darker toward the bottom, which leads the eye in
        const tuft = blend(x * 13, y * 24);
        setColour(glimpse, season.meadow, season.nearHills, 0.5 - 0.5 * depth, 0.80 + 0.42 * tuft - 0.22 * smooth((depth - 0.6) / 0.4));
        const bank = smooth(1 - (off - half) / (0.02 + 0.05 * near));
        mixColour(glimpse, season.leafDark, 0.45 * bank, 0.9);
        if (depth > 0.55 && blend(x * 42, y * 42) > 0.80 && blend(x * 5 + 9, y * 6) > 0.45) mixColour(glimpse, season.flowers, 1, 1);
        glimpse.angle = -1.35 + 0.5 * (tuft - 0.5);
        glimpse.looseness = 0.35;
    }

    function lookAtCottage(x: number, y: number, glimpse: Glimpse): void {
        const across = x - cottageX;
        const up = cottageY - y;
        if (across > 0.128 && across < 0.148 && up > 0.10 && up < 0.180) {
            // The chimney
            setColour(glimpse, season.wall, season.trunk, 0.35, across > 0.139 ? 0.8 : 1);
            glimpse.angle = Math.PI / 2;
            glimpse.looseness = 0.05;
        }
        const roofHalf = 0.108 - 0.55 * (up - 0.075);
        if (up > 0.070 && up < 0.150 && Math.abs(across - 0.085) < roofHalf + 0.012) {
            setColour(glimpse, season.roof, season.trunk, 0.10 + 0.25 * (blend(x * 70, y * 30) - 0.3), up < 0.078 ? 0.7 : 1);
            glimpse.angle = across < 0.085 ? -1.0 : 1.0;
            glimpse.looseness = 0.08;
            return;
        }
        if (up < 0 || up > 0.078 || across < 0 || across > 0.17) return;
        // The gable end is in the light, and the long side in shade
        setColour(glimpse, season.wall, season.skyHigh, across < 0.055 ? 0 : 0.28, 1);
        const isDoor = across > 0.100 && across < 0.118 && up < 0.048;
        const isWindow = up > 0.030 && up < 0.052 && ((across > 0.018 && across < 0.036) || (across > 0.072 && across < 0.088) || (across > 0.132 && across < 0.150));
        if (isDoor || isWindow) mixColour(glimpse, season.trunk, 0.88, 1);
        glimpse.angle = Math.PI / 2;
        glimpse.looseness = 0.08;
    }

    function lookAtTree({ x: treeX, foot, high, size, puffs }: Tree, x: number, y: number, glimpse: Glimpse): void {
        const away = x - treeX;
        if (Math.abs(away) > size * 1.9 || y > foot || y < foot - high - size) return;
        const up = (foot - y) / high;
        const lean = 0.10 * size * Math.sin(up * 4 + treeX * 9);
        const trunk = size * (0.115 - 0.075 * up + 0.10 * Math.max(0, 0.12 - up));
        if (up < 1 && Math.abs(away - lean) < trunk) {
            setColour(glimpse, season.trunk, season.skyLow, away < lean ? 0.28 : 0, 1);
            glimpse.angle = Math.PI / 2;
            glimpse.looseness = 0.08;
        }
        let inside = 0;
        let light = 0;
        for (let i = 0; i < puffs.length; i++) {
            const puff = puffs[i];
            const [puffX, puffY] = [x - treeX - puff.x, y - (foot - high) - puff.y];
            const share = 1 - Math.hypot(puffX, puffY) / puff.size;
            if (share <= inside) continue;
            inside = share;
            // The light comes from the top left
            light = 0.5 - 0.55 * ((puffX + 1.3 * puffY) / puff.size);
        }
        if (inside <= 0) return;
        const ragged = blend(x * 6.5 / size, y * 6.5 / size);
        if (ragged > season.leafiness * (0.55 + 1.6 * inside)) return;
        setColour(glimpse, season.leafDark, season.leafLight, Math.max(0, Math.min(1, light + 0.55 * (ragged - 0.45))), 1);
        glimpse.angle = -0.8 + 5 * away;
        glimpse.looseness = 0.9;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface Tree {
    readonly x: number;
    /** Where it stands, and how far up its leaves start. */
    readonly foot: number;
    readonly high: number;
    /** Roughly the radius of its leaves. */
    readonly size: number;
    /** The round masses of leaves that it's made of, from the top of its trunk. */
    readonly puffs: readonly { readonly x: number; readonly y: number; readonly size: number }[];
}

function createTree(random: Random, x: number, foot: number, high: number, size: number): Tree {
    const puffs = Array.from({ length: 7 }, (_, i) => {
        const angle = i * 2.4 + random.between(-0.3, 0.3);
        const out = i === 0 ? 0 : size * random.between(0.45, 0.78);
        return { x: out * Math.cos(angle), y: out * 0.80 * Math.sin(angle), size: size * random.between(0.52, 0.72) };
    });
    return { x, foot, high, size, puffs };
}

/** A smooth, uneven surface from 0 to 1, the same each time. */
function blend(x: number, y: number): number {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    const [partX, partY] = [smooth(x - column), smooth(y - row)];
    const top = pick(column, row) * (1 - partX) + pick(column + 1, row) * partX;
    const bottom = pick(column, row + 1) * (1 - partX) + pick(column + 1, row + 1) * partX;
    return top * (1 - partY) + bottom * partY;
}

function pick(column: number, row: number): number {
    let mixed = Math.imul(column, 374761393) + Math.imul(row, 668265263);
    mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
    return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

function smooth(share: number): number {
    const part = Math.max(0, Math.min(1, share));
    return part * part * (3 - 2 * part);
}

function setColour(glimpse: Glimpse, from: number, to: number, share: number, shade: number): void {
    const part = Math.max(0, Math.min(1, share));
    glimpse.red = ((from >> 16) * (1 - part) + (to >> 16) * part) / 255 * shade;
    glimpse.green = (((from >> 8) & 255) * (1 - part) + ((to >> 8) & 255) * part) / 255 * shade;
    glimpse.blue = ((from & 255) * (1 - part) + (to & 255) * part) / 255 * shade;
}

function mixColour(glimpse: Glimpse, colour: number, share: number, shade: number): void {
    glimpse.red += (((colour >> 16) / 255) * shade - glimpse.red) * share;
    glimpse.green += ((((colour >> 8) & 255) / 255) * shade - glimpse.green) * share;
    glimpse.blue += (((colour & 255) / 255) * shade - glimpse.blue) * share;
}
