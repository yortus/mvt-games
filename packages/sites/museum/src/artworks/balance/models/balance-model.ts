import type { Random } from '@mvtjs/game-kit/random';
import { BALANCE_PAINTS } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const BLOCK_COUNT = 11;

/**
 * A picture of coloured blocks that keeps its balance. The picture is split
 * in two, and each part is split again, and so on. The splits slide about,
 * and whenever the left and the right don't weigh the same, they slide back
 * until they do. The picture is 1 wide.
 */
export interface BalanceModel {
    /** Each block's left edge, top, width and height, one after another. */
    readonly places: Float32Array;
    /** Each block's red, green and blue, from 0 to 1, and then those of the disc in its middle. */
    readonly colours: Float32Array;
    /** The radius of the disc in each block, or 0 for a block that hasn't got one. */
    readonly discs: Float32Array;
    /** How far it is out of balance, from -1, when all the weight is far to the left, to 1. */
    readonly tilt: number;
    /** How much the splits wander, from 0 to 1. */
    restlessness: number;
    /** Changes the colour of the block at a place. */
    readonly changeBlockAt: (x: number, y: number) => void;
    /** Knocks every split out of place, and changes some of the colours. */
    readonly shake: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BalanceModelOptions {
    readonly random: Random;
    /** How high the picture is. */
    readonly height: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBalanceModel({ random, height }: BalanceModelOptions): BalanceModel {
    const parts = splitUp(random, height);
    const splits = parts.filter(({ first }) => first >= 0);
    const blocks = parts.filter(({ first }) => first < 0);
    const places = new Float32Array(BLOCK_COUNT * 4);
    const colours = new Float32Array(BLOCK_COUNT * 6);
    const discs = new Float32Array(BLOCK_COUNT);
    let restlessness = 0.4;
    let tilt = 0;
    let seconds = 0;
    /** When a block next changes its colour by itself. */
    let nextChange = random.between(6, 10);
    /** How long the splits have tried to find the balance, and failed. */
    let stuckSeconds = 0;
    layOut();
    // It starts in balance, or nearly
    for (let i = 0; i < 300; i++) slide(0.02);
    writeBlocks();

    return {
        places,
        colours,
        discs,
        get tilt() {
            return tilt;
        },
        get restlessness() {
            return restlessness;
        },
        set restlessness(value) {
            restlessness = value;
        },

        changeBlockAt(x, y) {
            const block = blocks.find((each) => x >= each.x && x < each.x + each.width && y >= each.y && y < each.y + each.height);
            if (block !== undefined) repaint(block);
        },

        shake() {
            for (const split of splits) {
                split.push = random.between(-1.6, 1.6);
                split.home = random.between(0.3, 0.7);
            }
            for (let i = 0; i < 4; i++) repaint(blocks[random.nextIndex(BLOCK_COUNT)]);
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            const deltaSeconds = Math.min(deltaMs, 100) / 1000;
            seconds += deltaSeconds;
            nextChange -= deltaSeconds * restlessness * 2;
            if (nextChange <= 0) {
                nextChange = random.between(6, 12);
                repaint(blocks[random.nextIndex(BLOCK_COUNT)]);
                splits[random.nextIndex(splits.length)].home = random.between(0.3, 0.7);
            }
            for (let i = 0; i < blocks.length; i++) blocks[i].changed = Math.min(1, blocks[i].changed + deltaSeconds / CHANGE_SECONDS);
            slide(deltaSeconds);
            stuckSeconds = Math.abs(tilt) > STUCK_TILT ? stuckSeconds + deltaSeconds : 0;
            if (stuckSeconds > STUCK_SECONDS) repaintToHelp();
            writeBlocks();
        },
    };

    /** Works out where each part is. A part comes before the two that it's split into. */
    function layOut(): void {
        for (let i = 0; i < parts.length; i++) {
            const { first, isSideways, share, x, y, width, height: high } = parts[i];
            if (first < 0) continue;
            const a = parts[first];
            const b = parts[first + 1];
            a.x = x;
            a.y = y;
            a.width = isSideways ? width * share : width;
            a.height = isSideways ? high : high * share;
            b.x = isSideways ? x + a.width : x;
            b.y = isSideways ? y : y + a.height;
            b.width = isSideways ? width - a.width : width;
            b.height = isSideways ? high : high - a.height;
        }
    }

    /** Adds up how hard each block pulls its side down: its weight, times how far out it stands. */
    function measureTurn(): number {
        let turn = 0;
        for (let i = 0; i < blocks.length; i++) {
            const { x, width, height: high, hasDisc, paint, paintBefore, discPaint, changed } = blocks[i];
            const eased = changed * changed * (3 - 2 * changed);
            const weight = BALANCE_PAINTS[paintBefore].weight * (1 - eased) + BALANCE_PAINTS[paint].weight * eased;
            const disc = hasDisc ? Math.PI * (DISC_SHARE * Math.min(width, high)) ** 2 : 0;
            turn += (weight * (width * high - disc) + BALANCE_PAINTS[discPaint].weight * disc) * (x + width / 2 - 0.5);
        }
        return turn;
    }

    function slide(deltaSeconds: number): void {
        const turn = measureTurn();
        // How much each split would help, if it moved a little
        let help = 1e-6;
        for (let i = 0; i < splits.length; i++) {
            const split = splits[i];
            const { share } = split;
            split.share = share + 0.01;
            layOut();
            split.help = (measureTurn() - turn) / 0.01;
            split.share = share;
            // One that's as far as it goes can't help any more
            const isAtLimit = split.help * turn > 0 ? share <= LEAST_SHARE : share >= 1 - LEAST_SHARE;
            if (isAtLimit) split.help = 0;
            help += split.help * split.help;
        }
        const fix = (turn / (help + 0.0003)) * (1 - Math.exp(-deltaSeconds * 1.6));
        for (let i = 0; i < splits.length; i++) {
            const split = splits[i];
            // Each one wanders round a place of its own, and is drawn back to it
            const wander = split.home + 0.13 * restlessness * Math.sin(seconds * split.pace + split.phase);
            split.push *= Math.exp(-deltaSeconds * 2.2);
            split.share += (wander - split.share) * (1 - Math.exp(-deltaSeconds * 0.16)) + split.push * deltaSeconds * 0.6 - split.help * fix;
            // Its place moves to wherever the balance puts it, or the two would pull against each other for ever
            split.home += (split.share - wander) * (1 - Math.exp(-deltaSeconds * 0.4));
            split.share = Math.max(LEAST_SHARE, Math.min(1 - LEAST_SHARE, split.share));
        }
        layOut();
        tilt = Math.max(-1, Math.min(1, measureTurn() / FULL_TURN));
    }

    function repaint(block: Part): void {
        block.paintBefore = block.paint;
        block.changed = 0;
        // Any paint but the one that it has, and never the same as its disc
        do {
            block.paint = random.nextIndex(BALANCE_PAINTS.length);
        } while (block.paint === block.paintBefore || (block.hasDisc && block.paint === block.discPaint));
    }

    /** Changes the one block whose new paint brings the picture nearest to balance, for when the splits can't slide any further. */
    function repaintToHelp(): void {
        stuckSeconds = 0;
        let nearest = Infinity;
        let best: { readonly block: Part; readonly paint: number } | undefined;
        for (const block of blocks) {
            const { paint: paintNow, paintBefore, changed } = block;
            block.changed = 1;
            for (let paint = 0; paint < BALANCE_PAINTS.length; paint++) {
                if (paint === paintNow || (block.hasDisc && paint === block.discPaint)) continue;
                block.paint = paint;
                const turn = Math.abs(measureTurn());
                if (turn >= nearest) continue;
                nearest = turn;
                best = { block, paint };
            }
            block.paint = paintNow;
            block.paintBefore = paintBefore;
            block.changed = changed;
        }
        if (best === undefined) return;
        best.block.paintBefore = best.block.paint;
        best.block.paint = best.paint;
        best.block.changed = 0;
    }

    function writeBlocks(): void {
        for (let i = 0; i < blocks.length; i++) {
            const { x, y, width, height: high, hasDisc, paint, paintBefore, discPaint, changed } = blocks[i];
            places[i * 4] = x;
            places[i * 4 + 1] = y;
            places[i * 4 + 2] = width;
            places[i * 4 + 3] = high;
            discs[i] = hasDisc ? DISC_SHARE * Math.min(width, high) : 0;
            const eased = changed * changed * (3 - 2 * changed);
            for (let each = 0; each < 3; each++) {
                const shift = 16 - 8 * each;
                const from = (BALANCE_PAINTS[paintBefore].colour >> shift) & 255;
                const to = (BALANCE_PAINTS[paint].colour >> shift) & 255;
                colours[i * 6 + each] = (from + (to - from) * eased) / 255;
                colours[i * 6 + 3 + each] = ((BALANCE_PAINTS[discPaint].colour >> shift) & 255) / 255;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A rectangle of the picture: one that is split in two, or a block. */
interface Part {
    x: number;
    y: number;
    width: number;
    height: number;
    /** Where the first of its two halves is in the list, with the second after it, or -1 for a block. */
    first: number;
    /** Whether its halves are side by side, rather than one above the other. */
    isSideways: boolean;
    /** How much of it the first half has, and the share that it's drawn back to. */
    share: number;
    home: number;
    /** How fast it wanders, and from where. */
    readonly pace: number;
    readonly phase: number;
    /** How fast a knock is still pushing it, and how much the balance changes as it moves. */
    push: number;
    help: number;
    /** A block's paint, the one before, and how much of the change is done. */
    paint: number;
    paintBefore: number;
    changed: number;
    readonly hasDisc: boolean;
    readonly discPaint: number;
}

const DISC_SHARE = 0.34;
const LEAST_SHARE = 0.17;
const CHANGE_SECONDS = 0.7;
/** How far out of balance is too far, and how long the splits have to put it right. */
const STUCK_TILT = 0.05;
const STUCK_SECONDS = 3.5;
/** How hard one side has to pull for the beam to tilt all the way. */
const FULL_TURN = 0.035;

/** Splits the picture, the largest part first, until there are enough blocks. */
function splitUp(random: Random, height: number): Part[] {
    const parts: Part[] = [createPart(random, 0, 0, 1, height)];
    for (let count = 1; count < BLOCK_COUNT; count++) {
        let largest = -1;
        for (let i = 0; i < parts.length; i++) {
            if (parts[i].first < 0 && (largest < 0 || parts[i].width * parts[i].height > parts[largest].width * parts[largest].height)) largest = i;
        }
        const part = parts[largest];
        part.first = parts.length;
        part.isSideways = part.width > part.height * random.between(0.8, 1.2);
        part.share = part.home = random.between(0.30, 0.70);
        const [across, down] = part.isSideways ? [part.width * part.share, part.height] : [part.width, part.height * part.share];
        parts.push(createPart(random, part.x, part.y, across, down));
        parts.push(part.isSideways
            ? createPart(random, part.x + across, part.y, part.width - across, part.height)
            : createPart(random, part.x, part.y + down, part.width, part.height - down));
    }
    return parts;
}

function createPart(random: Random, x: number, y: number, width: number, height: number): Part {
    const paint = random.nextIndex(BALANCE_PAINTS.length);
    return {
        x, y, width, height, first: -1, isSideways: false, share: 0.5, home: 0.5, pace: random.between(0.10, 0.28), phase: random.between(0, 6.28), push: 0, help: 0,
        paint, paintBefore: paint, changed: 1, hasDisc: random.next() < 0.36, discPaint: (paint + 1 + random.nextIndex(BALANCE_PAINTS.length - 1)) % BALANCE_PAINTS.length,
    };
}
