import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { BALL_RADIUS, type Bar, type FallingBallsModel, MOST_BALLS, RECENT_HIT_COUNT, SPOUT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FallingBallsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag draws a bar. */
    readonly model: FallingBallsModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the board, its bars in a colour for each note, and the balls. A bar lights up where a ball strikes it. */
export function FallingBallsView({ model, width, height }: FallingBallsViewBindings): Container {
    const bars = new Graphics();
    const draft = new Graphics();
    const flashes = Array.from({ length: RECENT_HIT_COUNT }, () => createFlash(height));
    const balls = Array.from({ length: MOST_BALLS }, () => drawBall(height));
    const view = new Container({ children: [drawBoard(width, height), bars, draft, ...flashes.map((flash) => flash.view), ...balls, drawSpout(height)] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.startBar(x / height, y / height),
        onMoved: (x, y) => model.stretchBar(x / height, y / height),
        onReleased: model.finishBar,
    });

    // Presentation state: how long ago each of the last few hits was
    let seenHits = model.hitCount;
    const flashMs = flashes.map(() => FLASH_MS);
    setUpdate(view, (deltaMs) => {
        for (let i = 0; i < flashMs.length; i++) flashMs[i] = Math.min(FLASH_MS, flashMs[i] + deltaMs);
        for (let i = Math.max(seenHits, model.hitCount - RECENT_HIT_COUNT) + 1; i <= model.hitCount; i++) flashMs[i % RECENT_HIT_COUNT] = 0;
        seenHits = model.hitCount;
    });
    let drawnBars = -1;
    let drawnDraft: Bar | undefined;
    setRefresh(view, () => {
        if (model.barsVersion !== drawnBars) {
            drawnBars = model.barsVersion;
            bars.clear();
            for (let i = 0; i < model.bars.length; i++) drawBar(bars, model.bars[i], height);
        }
        const { draftBar } = model;
        if (draftBar?.toX !== drawnDraft?.toX || draftBar?.toY !== drawnDraft?.toY) {
            drawnDraft = draftBar;
            draft.clear();
            if (draftBar !== undefined) drawBar(draft, draftBar, height);
        }
        for (let i = 0; i < flashes.length; i++) {
            const { view: flash, light, ring } = flashes[i];
            const part = flashMs[i] / FLASH_MS;
            flash.visible = part < 1;
            if (part === 1) continue;
            const hit = model.hitAt(i);
            const { bar } = hit;
            light.position.set(bar.fromX * height, bar.fromY * height);
            light.rotation = Math.atan2(bar.toY - bar.fromY, bar.toX - bar.fromX);
            light.scale.x = Math.hypot(bar.toX - bar.fromX, bar.toY - bar.fromY);
            light.alpha = (1 - part) * (1 - part) * (0.35 + 0.5 * hit.strength);
            ring.position.set(hit.x * height, hit.y * height);
            ring.tint = findColour(bar.note);
            ring.scale.set(0.3 + (0.5 + hit.strength) * Math.sqrt(part));
            ring.alpha = (1 - part) * 0.8;
        }
        for (let i = 0; i < balls.length; i++) {
            const isThere = i < model.balls.length;
            balls[i].visible = isThere;
            if (isThere) balls[i].position.set(model.balls[i].x * height, model.balls[i].y * height);
        }
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The light on a bar as a ball strikes it, and the ring that spreads from where it struck. */
interface Flash {
    readonly view: Container;
    readonly light: Graphics;
    readonly ring: Graphics;
}

const FLASH_MS = 520;
/** How thick a bar is, in heights of the board. A ball's middle turns back `BALL_RADIUS` from the middle of the bar, so half of it is less than that. */
const BAR_THICKNESS = 0.013;
/** From the longest bars to the shortest. */
const COLOURS: readonly number[] = [0x3f7fd0, 0x36a5b8, 0x46b27a, 0x9fbf45, 0xefc23f, 0xf0933c, 0xe8604c, 0xdc5c93];
const LOWEST_COLOUR_NOTE = 45;
const NOTES_PER_COLOUR = 4.5;

function findColour(note: number): number {
    return COLOURS[Math.min(COLOURS.length - 1, Math.max(0, Math.floor((note - LOWEST_COLOUR_NOTE) / NOTES_PER_COLOUR)))];
}

function drawBoard(width: number, height: number): Graphics {
    const board = new Graphics().rect(0, 0, width, height).fill(0x1c2233);
    // A faint grid of holes, as on a pegboard
    const gap = height / 18;
    for (let row = 0; row < 18; row++) {
        for (let column = 0; column < Math.round(width / gap); column++) board.circle((column + 0.5) * gap, (row + 0.5) * gap, 1.7).fill({ color: 0x0f1320, alpha: 0.9 });
    }
    return board;
}

function drawSpout(height: number): Graphics {
    const x = SPOUT.x * height;
    const y = SPOUT.y * height;
    return new Graphics()
        .poly([x - 34, 0, x + 34, 0, x + 13, y - 8, x + 13, y + 9, x - 13, y + 9, x - 13, y - 8]).fill(0xc9a25a)
        .poly([x - 34, 0, x - 22, 0, x - 5, y - 8, x - 5, y + 9, x - 13, y + 9, x - 13, y - 8]).fill(0xe6c989);
}

function drawBar(target: Graphics, bar: Bar, height: number): void {
    const { fromX, fromY, toX, toY, note } = bar;
    const width = BAR_THICKNESS * height;
    target.moveTo(fromX * height + 3, fromY * height + 5).lineTo(toX * height + 3, toY * height + 5).stroke({ color: 0x000000, width, cap: 'round', alpha: 0.35 });
    target.moveTo(fromX * height, fromY * height).lineTo(toX * height, toY * height).stroke({ color: findColour(note), width, cap: 'round' });
    // The two pins that hold it, where a real bar hardly moves
    for (const share of [0.224, 0.776]) target.circle((fromX + (toX - fromX) * share) * height, (fromY + (toY - fromY) * share) * height, 2).fill({ color: 0x141826, alpha: 0.8 });
}

function drawBall(height: number): Graphics {
    const radius = BALL_RADIUS * height;
    return new Graphics().circle(0, 0, radius).fill(0xf4efe4).circle(-radius * 0.3, -radius * 0.35, radius * 0.35).fill(0xffffff);
}

function createFlash(height: number): Flash {
    const light = new Graphics().rect(0, -BAR_THICKNESS * height * 0.6, height, BAR_THICKNESS * height * 1.2).fill(0xffffff);
    const ring = new Graphics().circle(0, 0, 34).stroke({ color: 0xffffff, width: 3 });
    return { view: new Container({ children: [light, ring] }), light, ring };
}
