// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Where the field is seen from, in its window: how big a square is shown,
 * and the point on the field at the window's middle. It fits the whole field
 * in, centred, as big as it goes up to the most a square is shown. Every
 * level's field fits the window, so nothing zooms or moves about.
 *
 * The window is measured in pixels from its top left corner. The field is
 * measured in squares, across and down from its top left post.
 */
export interface CameraViewModel {
    /** How big a square is shown, in pixels. */
    readonly zoom: number;
    /** The point on the field at the window's middle, in squares. */
    readonly centreX: number;
    readonly centreY: number;

    /** Fits a field `rows` squares high and `cols` squares wide into the window, as big as it goes up to the most zoom, and centres it. */
    fit: (rows: number, cols: number) => void;
    /** Where a point on the field is in the window. */
    toWindowX: (x: number) => number;
    toWindowY: (y: number) => number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CameraViewModelOptions {
    /** The window's size, in pixels. */
    readonly width: number;
    readonly height: number;
    /** The room left round the field, in pixels. */
    readonly margin: number;
    /** The most a square is shown at, in pixels, so a small field isn't shown huge. */
    readonly mostZoom: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a camera on a field of a single square, until it is fitted to one. */
export function createCameraViewModel(options: CameraViewModelOptions): CameraViewModel {
    const { width, height, margin, mostZoom } = options;
    let zoom = 1;
    let centreX = 0.5;
    let centreY = 0.5;

    return {
        get zoom() { return zoom; },
        get centreX() { return centreX; },
        get centreY() { return centreY; },
        fit(rows, cols) {
            zoom = Math.min(mostZoom, (width - margin * 2) / cols, (height - margin * 2) / rows);
            centreX = cols / 2;
            centreY = rows / 2;
        },
        toWindowX: (x) => width / 2 + (x - centreX) * zoom,
        toWindowY: (y) => height / 2 + (y - centreY) * zoom,
    };
}
