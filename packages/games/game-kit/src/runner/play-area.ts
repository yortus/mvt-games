// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Where an entry plays within the area it is given: scaled to fit, and
 * centred. The stage spans the whole area, in the entry's own pixels, so
 * anything drawn around the play area (touch controls) has room.
 */
export interface PlayArea {
    /** CSS pixels per entry pixel. */
    readonly scale: number;
    /** The whole area, in entry pixels. */
    readonly stageWidth: number;
    readonly stageHeight: number;
    /** The play area's top left corner on the stage, in entry pixels. */
    readonly offsetX: number;
    readonly offsetY: number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PlayAreaOptions {
    /** The area given, in CSS pixels. */
    readonly areaWidth: number;
    readonly areaHeight: number;
    /** The entry's play area, in its own pixels. */
    readonly screenWidth: number;
    readonly screenHeight: number;
    /**
     * Scale by whole numbers only, from 1x up, for crisp pixel art. The whole
     * numbers count the screen's own pixels, not CSS pixels, so each of the
     * entry's pixels covers the same number of them, whatever the device's
     * pixel ratio. Ignored when `hasTouchControls`.
     */
    readonly integerScale?: boolean;
    /** The screen's pixels to each CSS pixel, as `window.devicePixelRatio` says. Defaults to 1. */
    readonly devicePixelRatio?: number;
    /**
     * With `integerScale`, the screen's pixels to each of the entry's are a
     * multiple of this, where the area is big enough. At 2, detail drawn at
     * half the entry's pixels, such as small text, lands on whole screen
     * pixels too. Defaults to 1.
     */
    readonly scaleStep?: number;
    /** Leave room beside or below the play area for touch controls. */
    readonly hasTouchControls?: boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Fits an entry's play area into the area given. With touch controls, it
 * keeps a margin for them below the play area or beside it, whichever leaves
 * the play area larger, so the scale changes smoothly as the area turns from
 * portrait to landscape; in portrait, the play area sits at the top.
 */
export function fitPlayArea(options: PlayAreaOptions): PlayArea {
    const { areaWidth, areaHeight, screenWidth, screenHeight } = options;
    const hasTouchControls = options.hasTouchControls ?? false;

    // The largest scale that fits the play area wholly in the area
    const maxFitScale = Math.min(areaWidth / screenWidth, areaHeight / screenHeight);

    let scale = maxFitScale;
    if (hasTouchControls) {
        const portraitScale = Math.min(areaWidth / screenWidth, (areaHeight - TOUCH_MARGIN * 2) / screenHeight);
        const landscapeScale = Math.min((areaWidth - TOUCH_MARGIN * 2) / screenWidth, areaHeight / screenHeight);
        // Never smaller than MIN_TOUCH_SCALE, and never larger than fits
        scale = Math.min(maxFitScale, Math.max(MIN_TOUCH_SCALE, Math.max(portraitScale, landscapeScale)));
    }
    else if (options.integerScale) {
        const dpr = options.devicePixelRatio ?? 1;
        const step = options.scaleStep ?? 1;
        const screenPixels = scale * dpr;
        if (screenPixels >= step) scale = Math.floor(screenPixels / step) * step / dpr;
        else if (screenPixels >= 1) scale = Math.floor(screenPixels) / dpr;
    }
    if (!(scale > 0)) scale = 1;

    const stageWidth = Math.ceil(areaWidth / scale);
    const stageHeight = Math.ceil(areaHeight / scale);
    const offsetX = Math.floor((stageWidth - screenWidth) / 2);
    const isPortrait = areaHeight > areaWidth;
    const offsetY = hasTouchControls && isPortrait ? 0 : Math.floor((stageHeight - screenHeight) / 2);
    return { scale, stageWidth, stageHeight, offsetX, offsetY };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The margin kept for touch controls, in CSS pixels. */
const TOUCH_MARGIN = 80;

/** The smallest scale touch controls may squeeze the play area to. */
const MIN_TOUCH_SCALE = 0.3;
