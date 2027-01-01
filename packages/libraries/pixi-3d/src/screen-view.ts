import { ContainerTexture, FlatMaterial, Material3D, Mesh3D, PlaneGeometry, type ShaderBit } from '@pixi/3d';
import type { ColorSource, Container } from 'pixi.js';
import { refreshView, setRefresh, setUpdate, updateView } from '@mvtjs/utils';
import type { ValueOrGetter } from '@mvtjs/utils/jsx';
// Registers PixiJS 3D's scene nodes, so `updateView` and `refreshView` walk the screen
import './container3d-mixin';
import { createContentPointerForwarder } from './content-pointer-forwarder';
import { cancelScreenRender, requestScreenRender } from './screen-render-system';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ScreenViewBindings {
    /**
     * The 2D view that the screen shows, such as a scoreboard. It's drawn
     * upright, and fills the screen. The screen owns it, and destroys it
     * when the screen is destroyed.
     */
    readonly content: Container;
    /** The content's size, in its own pixels. */
    readonly contentWidth: number;
    readonly contentHeight: number;
    /** The screen's size in the scene, in world units. */
    readonly width: number;
    readonly height: number;
    /**
     * How many texture pixels to draw for each of the content's pixels.
     * Defaults to 1. A getter is read each time the content is drawn, so a
     * screen can be drawn sharper as the player comes up to it. Each change
     * makes the texture again, so return one of a few fixed values, rather
     * than one that follows the distance.
     */
    readonly resolution?: ValueOrGetter<number>;
    /** The colour drawn where the content leaves the screen empty. Defaults to black. */
    readonly clearColor?: ColorSource;
    /**
     * Whether the scene's lights light the screen, as they would a poster.
     * When it's absent or false, the screen shows the content's own colours
     * whatever the lighting, like a display.
     */
    readonly isLit?: boolean;
    /** Whether the content is pixel art, magnified with hard edges. Defaults to false. */
    readonly isPixelArt?: boolean;
    /** Whether the content's edges are smoothed as it's drawn. Defaults to false. */
    readonly antialias?: boolean;
    /**
     * Whether the texture has mipmaps: smaller copies of the picture, which
     * the GPU reads when the screen covers few pixels. Without them, a far
     * screen's thin lines and text break up, and shimmer as the camera moves.
     * They're made again each time the content is drawn, and take a third
     * more memory. Defaults to false.
     */
    readonly hasMipmaps?: boolean;
    /**
     * Whether a pointer on the screen reaches the content, so the player can
     * press the buttons drawn on it. While it doesn't, a press passes
     * through to whatever is behind the screen. Defaults to false.
     */
    readonly isInteractive?: ValueOrGetter<boolean>;
    /**
     * Whether the content runs. While it doesn't, the screen's steps leave
     * the content alone, and the screen keeps the last picture that it drew,
     * so a still screen costs no more than any other mesh. The screen always
     * draws the content once, so it's never blank. Defaults to true.
     */
    readonly isLive?: ValueOrGetter<boolean>;
    /**
     * The shortest time between one picture and the next, in milliseconds.
     * A far screen hardly shows its movement, so drawing it less often
     * leaves more time for the rest of the scene. The content then moves in
     * fewer, longer steps, and keeps its own speed. Defaults to 0, which
     * draws every frame.
     */
    readonly minFrameMs?: ValueOrGetter<number>;
    /** Shader code to add to the screen's material, such as a colour correction. Read once. */
    readonly extraBits?: readonly ShaderBit[];
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Shows a 2D view on a screen in a 3D scene, such as a scoreboard over the
 * track, or a game on an arcade cabinet. The screen is a plane, centred on
 * its origin and facing +z, that shows the content through a texture.
 *
 * The content isn't in the 2D stage or in the scene, so `updateView` and
 * `refreshView` never reach it on their own. Instead, the screen's update
 * step updates the content, and its refresh step refreshes it. The renderer
 * that draws the scene then draws the screen's texture, just before it
 * draws the scene. This works from the first frame, so a visual test or a
 * thumbnail shows the content.
 *
 * The screen owns its texture, plane, material and content, and destroys
 * them all when it's destroyed.
 */
export function ScreenView(bindings: ScreenViewBindings): Mesh3D {
    const { content, contentWidth, contentHeight, width, height, resolution = 1, isInteractive = false, isLive = true, minFrameMs = 0 } = bindings;
    let drawnResolution = readValue(resolution);
    const texture = new ContainerTexture({
        container: content,
        width: contentWidth,
        height: contentHeight,
        resolution: drawnResolution,
        clearColor: bindings.clearColor ?? 'black',
        antialias: bindings.antialias ?? false,
    });
    if (bindings.isPixelArt === true) texture.source.scaleMode = 'nearest';
    if (bindings.hasMipmaps === true) {
        // Pixi reads this only as it first draws the texture
        texture.source.autoGenerateMipmaps = true;
        texture.source.mipmapFilter = 'linear';
        // Keeps a screen seen from the side as sharp as one seen from the front
        texture.source.style.maxAnisotropy = 8;
    }
    const geometry = new PlaneGeometry({ width, height });
    const extraBits = [...(bindings.extraBits ?? [])];
    const material = bindings.isLit === true
        ? new Material3D({ baseColorTexture: texture, extraBits })
        : new FlatMaterial({ baseColorTexture: texture, extraBits });
    const screen = new Mesh3D({ geometry, material });
    const pointer = isInteractive === false
        ? undefined
        : createContentPointerForwarder({ screen, width, height, content, contentWidth, contentHeight });

    // Whether the content has been drawn, so a screen that isn't live still shows a picture
    let isDrawn = false;
    // The time that the content hasn't moved by yet, and whether it has moved since it was last drawn
    let waitingMs = 0;
    let isMoved = false;

    setUpdate(screen, (deltaMs) => {
        if (!readValue(isLive)) return;
        waitingMs += deltaMs;
        if (waitingMs < readValue(minFrameMs) - FRAME_SLACK_MS) return;
        updateView(content, waitingMs);
        waitingMs = 0;
        isMoved = true;
    });
    setRefresh(screen, () => {
        if (!isDrawn || (readValue(isLive) && (isMoved || readValue(minFrameMs) === 0))) {
            isDrawn = true;
            isMoved = false;
            const nextResolution = readValue(resolution);
            if (nextResolution !== drawnResolution) {
                drawnResolution = nextResolution;
                texture.source.resize(contentWidth, contentHeight, nextResolution);
            }
            refreshView(content);
            requestScreenRender(screen, texture);
        }
        pointer?.setEnabled(readValue(isInteractive));
    });
    screen.on('destroyed', () => {
        cancelScreenRender(screen);
        material.destroy();
        geometry.destroy(true);
        // Frees the texture's source, and destroys the content with its children
        texture.destroy({ container: true });
    });
    return screen;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much sooner than its time a picture can come. Frames are never exactly as long as each other, and waiting for one more would be too long. */
const FRAME_SLACK_MS = 4;

function readValue<T extends number | boolean>(value: ValueOrGetter<T>): T {
    return typeof value === 'function' ? value() : value;
}
