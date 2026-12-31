// These are the visual test harness's own tests. Each one checks one case
// of drawing a view on a canvas: a canvas that the pose draws, a Pixi or
// three.js view, or a view of this file's own.
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { AmbientLight, DirectionalLight, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, TorusKnotGeometry } from 'three';
import { describe, expect, it, onTestFinished } from 'vitest';
import config from '../../../vsnap.config';
import { getPixiRenderer, pixiTest } from '../../pixi';
import { type ThreeImageOptions, threeTest } from '../../three';
import { canvasTest, createCanvasTest } from '../canvas-test';
import { OWN_BASE } from '../declaration';
import { canvasFilmstrip } from '../filmstrip';
import { loadVsnapConfig } from '../vsnap-config';

const KNOT: ThreeImageOptions = { width: 200, height: 150, camera: createKnotCamera };

pixiTest('framed by its bounds', () => new Graphics().circle(0, 0, 30).fill(0x5bd1ff));

pixiTest('placed by its own position', () => {
    const view = new Graphics().rect(0, 0, 60, 20).fill(0xffe45c);
    view.position.set(400, 300);
    return view;
});

pixiTest('at a fixed size', { width: 100, height: 60 }, () => new Graphics().rect(10, 10, 40, 40).fill(0xff4f8b));

// Each axis is framed on its own: the width runs from 0 to 100, so the bar
// is 10 pixels in, and the height is the bar's, with the margin.
pixiTest('at a fixed width, framed by its bounds in height', { width: 100 }, () => new Graphics().rect(10, 200, 40, 20).fill(0xff4f8b));

// A view that builds itself with a renderer, such as with generateTexture,
// gets the one that draws the images. The texture is the test's own.
pixiTest('a texture made with the shared renderer', async () => {
    const renderer = await getPixiRenderer();
    const texture = renderer.generateTexture(new Graphics().star(0, 0, 5, 20).fill(0xffe45c));
    onTestFinished(() => texture.destroy(true));
    return new Sprite(texture);
});

// Vitest's skipIf and runIf work on a test function as on test: this one is
// skipped, and this one runs.
pixiTest.skipIf(true)('skipped by skipIf', () => new Graphics().rect(0, 0, 10, 10).fill(0xff0000));
pixiTest.runIf(true)('run by runIf', () => new Graphics().rect(0, 0, 12, 12).fill(0x2fd27a));

// Pixel art is drawn with hard edges and whole pixels.
pixiTest('pixel art', { pixelArt: true }, () => new Graphics().circle(20, 20, 16).fill(0x2fd27a));

// A smooth view over the size budget (500,000 pixels) is drawn at half
// resolution to fit it.
pixiTest('smooth, over the budget', () => new Graphics().roundRect(0, 0, 1200, 600, 48).fill(0x5bd1ff).circle(600, 300, 200).fill(0xff4f8b));

pixiTest('canvas text', () => new Text({ text: 'SPIN 1,250', style: { fontFamily: '"Segoe UI", sans-serif', fontSize: 24, fontWeight: '900', fill: 0xffffff } }));

// The test fonts lack these characters, so each is drawn as a box with
// its code point inside.
pixiTest('characters the test fonts lack', () => new Text({ text: 'A ★☆ 😀', style: { fontFamily: 'sans-serif', fontSize: 40, fill: 0xffffff } }));

it('draws two characters that the test fonts lack differently', () => {
    const draw = (text: string): Uint8ClampedArray => {
        const ctx = new OffscreenCanvas(60, 60).getContext('2d');
        if (ctx === null) throw new Error('The browser gave no 2D context.');
        ctx.font = '40px sans-serif';
        ctx.fillText(text, 4, 48);
        return ctx.getImageData(0, 0, 60, 60).data;
    };
    expect(draw('★')).not.toEqual(draw('☆'));
});

// Every generic family is drawn in a test font. Letter spacing in em is a
// share of the font's size, and start and end alignment follow the text's
// direction: each row of this canvas ends at its right edge.
canvasTest('canvas text, spaced in em and aligned right to left', () => {
    const families = ['cursive', 'fantasy', 'emoji', 'math', 'fangsong'];
    const canvas = new OffscreenCanvas(200, 20 + families.length * 22);
    const ctx = canvas.getContext('2d');
    if (ctx === null) throw new Error('The browser gave no 2D context.');
    ctx.fillStyle = '#202024';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.direction = 'rtl';
    ctx.textAlign = 'start';
    for (let i = 0; i < families.length; i++) {
        ctx.font = `16px ${families[i]}`;
        ctx.letterSpacing = i % 2 === 0 ? '0.25em' : '0px';
        ctx.fillText(families[i], 192, 26 + i * 22);
    }
    return canvas;
});

describe('canvas text measured', () => {
    const measure = (set: (ctx: OffscreenCanvasRenderingContext2D) => void): TextMetrics => {
        const ctx = new OffscreenCanvas(10, 10).getContext('2d');
        if (ctx === null) throw new Error('The browser gave no 2D context.');
        ctx.font = '20px sans-serif';
        set(ctx);
        return ctx.measureText('Spin');
    };

    it('takes letter spacing in em as a share of the font\'s size', () => {
        expect(measure((ctx) => (ctx.letterSpacing = '0.5em')).width).toBe(measure((ctx) => (ctx.letterSpacing = '10px')).width);
    });

    it('aligns start and end text by its direction', () => {
        const right = measure((ctx) => (ctx.textAlign = 'right')).actualBoundingBoxRight;
        expect(measure((ctx) => {
            ctx.direction = 'rtl';
            ctx.textAlign = 'start';
        }).actualBoundingBoxRight).toBe(right);
        expect(measure((ctx) => (ctx.textAlign = 'end')).actualBoundingBoxRight).toBe(right);
        expect(measure((ctx) => {
            ctx.direction = 'rtl';
            ctx.textAlign = 'end';
        }).actualBoundingBoxRight).toBe(measure((ctx) => (ctx.textAlign = 'left')).actualBoundingBoxRight);
    });
});

// Random numbers start from the same seed in every test, whatever ran
// before, crypto's too. The first test draws some, and the later ones, which
// need it to have run, draw the same.
describe('random numbers', { shuffle: false }, () => {
    const drawNumbers = (): unknown[] => [Math.random(), crypto.getRandomValues(new Uint32Array(2)).join(), crypto.randomUUID(), Math.random()];
    let first: unknown[] | undefined;

    it('are seeded', () => {
        first = drawNumbers();
        expect(first[2]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
        expect(crypto.getRandomValues(new Uint8Array(4))).not.toEqual(crypto.getRandomValues(new Uint8Array(4)));
    });

    it('start again from the seed in the next test', ({ skip }) => {
        if (first === undefined) return skip();
        expect(drawNumbers()).toEqual(first);
    });

    it('come from two generators, so that crypto doesn\'t change Math.random', ({ skip }) => {
        if (first === undefined) return skip();
        const plain = Math.random();
        crypto.getRandomValues(new Uint8Array(4));
        expect([plain, Math.random()]).toEqual([first[0], first[3]]);
    });
});

// The project's prepare runs after the pose, as a refresh step would. This
// package's vsnap.config.ts prepares the views named for it. Without it,
// the bar would have no width, and the knot would face the camera square
// on.
// The last test checks what the first one's view became, so they keep their
// order in a shuffled run.
describe('with a prepare hook', { shuffle: false }, () => {
    let bar: Container | undefined;
    pixiTest('a Pixi view', () => (bar = new Container({ label: 'bar' })));
    threeTest('a three.js view', KNOT, () => {
        const knot = createKnot();
        knot.name = 'turned';
        return knot;
    });

    it('disposes of a view with the project\'s dispose', () => {
        expect(bar?.label).toBe('bar, disposed by vsnap.config.ts');
    });
});

// A test that imports the project's vsnap.config.ts gets the module that
// the page loaded, not a second copy with state of its own.
it('shares vsnap.config.ts with the page', async () => {
    expect(await loadVsnapConfig()).toBe(config);
});

describe('three.js', () => {
    threeTest('lit by its own lights, with the camera given', KNOT, () => createKnot());

    // A three.js image is always antialiased. So over the size budget, it
    // is drawn at half resolution, as a smooth Pixi view is.
    threeTest('over the budget', { width: 1200, height: 600, camera: createKnotCamera, background: 0x15102b }, () => createKnot());
});

// A view of another renderer, with a test function that createCanvasTest
// creates for it. Its draw returns the canvas that it drew on.
interface Sketch {
    readonly paint: (ctx: CanvasRenderingContext2D) => void;
}

const sketchTest = createCanvasTest<Sketch, { readonly width?: number; readonly height?: number }>({
    viewName: 'a sketch',
    isView: (value) => typeof (value as Partial<Sketch> | undefined)?.paint === 'function',
    draw: (view, options) => {
        const canvas = document.createElement('canvas');
        canvas.width = options.width ?? 80;
        canvas.height = options.height ?? 60;
        const ctx = canvas.getContext('2d');
        if (ctx === null) throw new Error('The browser gave no 2D canvas context.');
        ctx.fillStyle = '#202024';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        view.paint(ctx);
        return canvas;
    },
});

sketchTest('a kind of the project\'s own', { width: 90 }, () => ({
    paint: (ctx) => {
        ctx.fillStyle = '#5bd1ff';
        ctx.fillRect(10, 10, 30, 40);
        ctx.fillStyle = '#ff4f8b';
        ctx.beginPath();
        ctx.arc(62, 30, 18, 0, Math.PI * 2);
        ctx.fill();
    },
}));

// A pose may draw a canvas itself, with any renderer, and return it.
describe('a canvas the pose drew', () => {
    canvasTest('in 2D', () => {
        const canvas = document.createElement('canvas');
        canvas.width = 120;
        canvas.height = 60;
        const ctx = canvas.getContext('2d');
        if (ctx === null) throw new Error('The browser gave no 2D canvas context.');
        ctx.fillStyle = '#202024';
        ctx.fillRect(0, 0, 120, 60);
        ctx.fillStyle = '#ffe45c';
        ctx.beginPath();
        ctx.arc(30, 30, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 16px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('2D', 62, 36);
        return canvas;
    });

    canvasTest('with WebGL', () => {
        const canvas = new OffscreenCanvas(80, 60);
        const gl = canvas.getContext('webgl2');
        if (gl === null) throw new Error('The browser gave no WebGL 2 context.');
        gl.enable(gl.SCISSOR_TEST);
        gl.clearColor(0.125, 0.125, 0.14, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.scissor(10, 10, 30, 40);
        gl.clearColor(1, 0.31, 0.545, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.scissor(46, 24, 24, 24);
        gl.clearColor(0.357, 0.82, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return canvas;
    });
});

// Each test function rejects a view that isn't its own, with what to use
// instead. The types would reject these poses, as they should.
describe('a view of another renderer', () => {
    const view = (): never => new Graphics().rect(0, 0, 10, 10).fill(0xffffff) as never;
    canvasTest('posed for canvasTest', { fails: true }, view);
    threeTest('posed for threeTest', { ...KNOT, fails: true }, view);
    pixiTest('a canvas, posed for pixiTest', { fails: true }, () => new OffscreenCanvas(10, 10) as never);
    // Only the draw command draws a filmstrip.
    canvasFilmstrip('a filmstrip', { fails: true, frames: 1, everyMs: 16 }, () => ({ view: new OffscreenCanvas(10, 10), advance: () => undefined }));
});

function createKnot(): Group {
    const group = new Group();
    const light = new DirectionalLight(0xffffff, 2);
    light.position.set(2, 3, 4);
    group.add(new Mesh(new TorusKnotGeometry(1, 0.32, 96, 16), new MeshStandardMaterial({ color: 0x2fd27a, roughness: 0.4 })));
    group.add(new AmbientLight(0xffffff, 0.4), light);
    return group;
}

function createKnotCamera(): PerspectiveCamera {
    const camera = new PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 6);
    return camera;
}

// An error that v-snap throws points at the test's declaration, by leaving
// out the frames whose URLs start with this one. Vite rewrites some URLs as
// it serves a module, so this is checked in the page.
it("finds the folder of v-snap's own modules", () => {
    expect(OWN_BASE).toMatch(/\/src\/$/);
});
