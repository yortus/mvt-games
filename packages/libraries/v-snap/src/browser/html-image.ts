import { inject } from 'vitest';
import { page } from 'vitest/browser';
import { adoptHtmlRules, flattenScrollContainers, listElements, pixelateRotatedImages, quantizeFontSizes, settleAnimations } from './html-rules';
import { visualCommands } from './judge';
import { fitImage } from '../shared';
import type { ColorScheme, VisualImageId, VisualRect, VisualVerdict } from '../protocol';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface HtmlImageOptions<E extends Element = Element> {
    /** The image's size in CSS pixels. By default, it is the element's own size, as the element lays itself out. */
    readonly width?: number;
    readonly height?: number;
    /**
     * The background, as a CSS colour or a number such as `0x202024`, as
     * canvas tests take it. By default, it is the same dark grey as canvas
     * images.
     */
    readonly background?: string | number;
    /**
     * A step that acts on the view once it is in the page, after the kind's
     * `prepare`, and before its image is taken: hovering over it, focusing
     * it or opening a menu, such as with Vitest's `userEvent`, or measuring
     * its layout. After the image, the pointer is moved off the page, so
     * that a hover doesn't reach the next test.
     */
    readonly act?: (view: E) => void | Promise<void>;
    /**
     * The test page's viewport, in CSS pixels, for a view whose layout
     * depends on it, such as through media queries. It can't be bigger than
     * the page, which `vsnap()`'s `viewport` option sets. By default, it is
     * the page's size.
     */
    readonly viewport?: { readonly width: number; readonly height: number };
    /** The colour scheme that the page's `prefers-color-scheme` media queries see. By default, it is v-snap's `colorScheme` option, which is `dark` unless you set it. */
    readonly colorScheme?: ColorScheme;
    /**
     * The space around the view, in CSS pixels, that the image takes in
     * too: for what the view draws outside its box, such as a shadow, an
     * outline or a focus ring. It adds to the image's `width` and `height`.
     * By default, it is 0, and the image is the view's box.
     */
    readonly margin?: number;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Captures an element and returns the verdict. It sets the page's viewport
 * and colour scheme, if the options give them. It mounts the element in a
 * host element, which shrinks to fit it or takes the given size, with the
 * margin around it. It gives the page's rules to the element's shadow roots,
 * and rounds font sizes to quarter pixels (`quantizeFontSizes`). Then it
 * prepares the element, if the options say how, and runs the test's `act`
 * step, so that both see the element in the page, laid out as its image
 * will be. Those steps can change the view, so the rules and the rounding
 * are applied again after them. Then it brings the view's animations to
 * rest, waits for its fonts, its `<img>` elements and the images that its
 * styles use, and sizes the host to a root that takes no room in it. Node
 * captures the host's rectangle through the DevTools protocol and judges
 * it. The element is removed afterwards, whatever happens. HTML images are
 * always full size, because the browser's own scaling differs between
 * systems. So an HTML image over the size budget fails, and so does one
 * bigger than the page, which can't be captured.
 */
export async function captureHtmlImage(
    element: Element,
    options: HtmlImageOptions & { readonly maxPixels: number; readonly prepare?: (element: Element) => void },
    id: VisualImageId,
): Promise<VisualVerdict & { readonly captureMs: number; readonly prepareMs: number; readonly width: number; readonly height: number }> {
    const margin = options.margin ?? 0;
    if (!(margin >= 0)) throw new Error(`The test's margin is ${margin}, but a margin is 0 or more pixels.`);
    const restorePage = await setUpPage(options);
    const host = document.createElement('div');
    host.style.cssText = `position:absolute;left:0;top:0;display:inline-block;padding:${margin}px;background:${toCssColour(options.background ?? DEFAULT_BACKGROUND)};`;
    if (options.width !== undefined) host.style.width = `${options.width}px`;
    if (options.height !== undefined) host.style.height = `${options.height}px`;
    host.append(element);
    document.body.append(host);
    try {
        adoptHtmlRules(host);
        await document.fonts.ready;
        const unround = quantizeFontSizes(host);
        const prepared = performance.now();
        options.prepare?.(element);
        await options.act?.(element);
        const prepareMs = performance.now() - prepared;
        adoptHtmlRules(host);
        await document.fonts.ready;
        unround();
        quantizeFontSizes(host);
        pixelateRotatedImages(host);
        flattenScrollContainers(host);
        // Wait until every `<img>` element is loaded and decoded, lazy ones
        // too. A lazy one that is off screen never loads, so each one is made
        // eager.
        await Promise.all(listElements(host).filter((e) => e instanceof HTMLImageElement).map((image) => {
            image.loading = 'eager';
            return image.decode().catch(() => undefined);
        }));
        await loadStyleImages(host);
        await settleAnimations(host);
        // A view may lay itself out in an animation frame, as CodeMirror does
        // when it measures its lines, or in a ResizeObserver callback. Two
        // frames give it time to settle, however slow the machine is, so the
        // image never catches it halfway.
        for (let i = 0; i < 2; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
        // The host is at the page's top left. A pose or an earlier test that
        // focused an element lower down may have scrolled the page.
        scrollTo(0, 0);
        fitOutOfFlowRoot(host, element, options);
        checkFitsPage(host);
        const rect = measureRect(host);
        const fit = fitImage({ width: rect.width, height: rect.height, maxPixels: options.maxPixels, canScale: false, advice: 'HTML is drawn at full size, so give the view a smaller size, or pose part of it.' });
        if ('problem' in fit) throw new Error(fit.problem);
        const verdict = await visualCommands.captureVisualImage({ ...id, rect });
        return { ...verdict, prepareMs, width: rect.width, height: rect.height };
    }
    finally {
        host.remove();
        await restorePage();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const DEFAULT_BACKGROUND = '#202024';

/**
 * Sets the page up as a test's options say: its viewport and colour scheme,
 * if they differ from the page's own. It moves the pointer off the page too,
 * so that an element is hovered only if the test's `act` step hovers it. A
 * browser can start with its pointer at the page's top left corner, as
 * Chromium did on a Linux CI runner, and an earlier test's `act` step may
 * have left it anywhere. Returns a step that puts the page back as it was.
 */
async function setUpPage(options: HtmlImageOptions): Promise<() => Promise<void>> {
    await visualCommands.moveVisualPointerAway();
    const defaults = { viewport: inject('vsnapViewport'), colorScheme: inject('vsnapColorScheme') };
    const viewport = options.viewport;
    const isResized = viewport !== undefined && (viewport.width !== defaults.viewport.width || viewport.height !== defaults.viewport.height);
    if (viewport !== undefined && (viewport.width > defaults.viewport.width || viewport.height > defaults.viewport.height)) {
        throw new Error(
            `The test's viewport, ${viewport.width}x${viewport.height}, is bigger than the test page, ${defaults.viewport.width}x${defaults.viewport.height}. The browser would scale the image to fit. `
            + "Make the test's viewport smaller, or make the page bigger with v-snap's viewport option, in vitest.config.ts.",
        );
    }
    const isRecoloured = options.colorScheme !== undefined && options.colorScheme !== defaults.colorScheme;
    if (isResized) await page.viewport(viewport.width, viewport.height);
    if (isRecoloured) await visualCommands.setVisualColorScheme(options.colorScheme);
    return async () => {
        if (isResized) await page.viewport(defaults.viewport.width, defaults.viewport.height);
        if (isRecoloured) await visualCommands.setVisualColorScheme(defaults.colorScheme);
    };
}

/** Returns a colour as CSS: a number such as `0x202024` as `#202024`, and a CSS colour as it is. */
function toCssColour(colour: string | number): string {
    return typeof colour === 'number' ? `#${colour.toString(16).padStart(6, '0')}` : colour;
}

/**
 * Sizes the host to a root element that takes no room in it, because its
 * position is `absolute` or `fixed`, such as a modal overlay's. The host
 * would otherwise be empty. It reaches the element's right and bottom edges,
 * so the image holds the element where the page draws it. A size that the
 * test gives is kept.
 */
function fitOutOfFlowRoot(host: HTMLElement, element: Element, options: HtmlImageOptions): void {
    const position = getComputedStyle(element).position;
    if (position !== 'absolute' && position !== 'fixed') return;
    const hostBox = host.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    const margin = options.margin ?? 0;
    if (options.width === undefined) host.style.width = `${Math.max(0, Math.ceil(box.right - hostBox.left - margin))}px`;
    if (options.height === undefined) host.style.height = `${Math.max(0, Math.ceil(box.bottom - hostBox.top - margin))}px`;
}

/**
 * Throws if the host has no area, so that there is nothing to capture, or
 * if it goes past the page, which is the viewport's size. The part past the
 * page isn't drawn, so its capture would be blank there.
 */
function checkFitsPage(host: HTMLElement): void {
    const box = host.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) {
        throw new Error(`The view is ${Math.ceil(box.width)}x${Math.ceil(box.height)}, so there is nothing to capture. Give it content, or a size, or give the test a width and height.`);
    }
    if (box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight) return;
    throw new Error(`The view is ${Math.ceil(box.width)}x${Math.ceil(box.height)}, which goes past the test page's ${innerWidth}x${innerHeight} viewport, so the part past it can't be captured. Give the view a smaller size, or pose part of it.`);
}

/**
 * Loads and decodes the images that the host's styles use, so that they are
 * drawn before the capture: backgrounds, border images, generated content,
 * list markers and masks, of every element and of its ::before and ::after, and the images
 * of SVG `<image>` elements and video posters. It then waits for two frames,
 * so that the page draws them, but only if there were any.
 */
async function loadStyleImages(host: HTMLElement): Promise<void> {
    const urls = new Set<string>();
    for (const element of listElements(host)) {
        for (const pseudo of [undefined, '::before', '::after']) {
            const style = getComputedStyle(element, pseudo);
            for (let i = 0; i < IMAGE_PROPERTIES.length; i++) {
                for (const match of style.getPropertyValue(IMAGE_PROPERTIES[i]).matchAll(CSS_URL)) urls.add(match[2]);
            }
        }
        if (element instanceof SVGImageElement && element.href.baseVal !== '') urls.add(element.href.baseVal);
        if (element instanceof HTMLVideoElement && element.poster !== '') urls.add(element.poster);
    }
    if (urls.size === 0) return;
    await Promise.all([...urls].map((url) => {
        const image = new Image();
        image.src = url;
        return image.decode().catch(() => undefined);
    }));
    for (let i = 0; i < 2; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
}

/** The style properties that can hold images. */
const IMAGE_PROPERTIES = ['background-image', 'border-image-source', 'content', 'list-style-image', 'mask-image'];

/** Matches each `url(...)` in a computed style, with its address in the second group. */
const CSS_URL = /url\((["']?)(.*?)\1\)/g;

/**
 * Returns the host's rectangle in the top-level page, which holds the test's
 * page in an iframe. The rectangle is rounded outwards to whole pixels, as
 * Playwright's element screenshots are.
 */
function measureRect(host: HTMLElement): VisualRect {
    const box = host.getBoundingClientRect();
    const frame = window.frameElement?.getBoundingClientRect();
    const left = box.left + (frame?.left ?? 0);
    const top = box.top + (frame?.top ?? 0);
    const x = Math.floor(left);
    const y = Math.floor(top);
    return { x, y, width: Math.ceil(left + box.width) - x, height: Math.ceil(top + box.height) - y };
}
