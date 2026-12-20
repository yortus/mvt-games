// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Where the paddock is seen from, in its window: how far it is zoomed, and
 * the point on it at the window's middle. It starts with the whole paddock
 * in view, and is zoomed in on a big one, and moved about it. A small one
 * fits the window already, and can't be zoomed.
 *
 * The window is measured in pixels from its top left corner. The paddock is
 * measured in squares, across and down from its top left post.
 */
export interface CameraViewModel {
    /** How big a square is shown, in pixels. */
    readonly zoom: number;
    /** The point on the paddock at the window's middle, in squares. */
    readonly centreX: number;
    readonly centreY: number;
    /** Whether the paddock can be zoomed in further, or out further. */
    readonly canZoomIn: boolean;
    readonly canZoomOut: boolean;

    /** Fits a paddock `rows` squares high and `cols` squares wide into the window, as big as it goes up to the most zoom, and centres it. */
    fit: (rows: number, cols: number) => void;
    /** Moves the paddock by (`deltaX`, `deltaY`) pixels, as far as it goes. */
    panBy: (deltaX: number, deltaY: number) => void;
    /** Zooms in by `factor`, or out with a factor under 1, as far as it goes, keeping the point on the paddock at (`x`, `y`) in the window where it is. */
    zoomAt: (factor: number, x: number, y: number) => void;
    /** Where a point on the paddock is in the window, and back. */
    toWindowX: (x: number) => number;
    toWindowY: (y: number) => number;
    toPaddockX: (x: number) => number;
    toPaddockY: (y: number) => number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CameraViewModelOptions {
    /** The window's size, in pixels. */
    readonly width: number;
    readonly height: number;
    /** The room left round the paddock, in pixels. */
    readonly margin: number;
    /** The most a square is zoomed to, in pixels. A paddock that fits only bigger than this is shown that big, and can't be zoomed. */
    readonly mostZoom: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a camera on a paddock of a single square, until it is fitted to one. */
export function createCameraViewModel(options: CameraViewModelOptions): CameraViewModel {
    const { width, height, margin, mostZoom } = options;
    let rows = 1;
    let cols = 1;
    let leastZoom = 1;
    let zoom = 1;
    let centreX = 0.5;
    let centreY = 0.5;

    const camera: CameraViewModel = {
        get zoom() { return zoom; },
        get centreX() { return centreX; },
        get centreY() { return centreY; },
        get canZoomIn() { return zoom < mostZoom - ZOOM_SLACK; },
        get canZoomOut() { return zoom > leastZoom + ZOOM_SLACK; },
        fit(nextRows, nextCols) {
            rows = nextRows;
            cols = nextCols;
            leastZoom = Math.min(mostZoom, (width - margin * 2) / cols, (height - margin * 2) / rows);
            zoom = leastZoom;
            centreX = cols / 2;
            centreY = rows / 2;
        },
        panBy(deltaX, deltaY) {
            centreX = keepInView(centreX - deltaX / zoom, cols, width);
            centreY = keepInView(centreY - deltaY / zoom, rows, height);
        },
        zoomAt(factor, x, y) {
            const pointX = camera.toPaddockX(x);
            const pointY = camera.toPaddockY(y);
            zoom = Math.min(Math.max(mostZoom, leastZoom), Math.max(leastZoom, zoom * factor));
            centreX = keepInView(pointX - (x - width / 2) / zoom, cols, width);
            centreY = keepInView(pointY - (y - height / 2) / zoom, rows, height);
        },
        toWindowX: (x) => width / 2 + (x - centreX) * zoom,
        toWindowY: (y) => height / 2 + (y - centreY) * zoom,
        toPaddockX: (x) => centreX + (x - width / 2) / zoom,
        toPaddockY: (y) => centreY + (y - height / 2) / zoom,
    };
    return camera;

    /**
     * Returns `centre` moved as little as it takes to keep the paddock, `size`
     * squares along, in a window `room` pixels along. A paddock that fits is
     * kept in the middle. One that doesn't may go no further than its margin
     * from either edge.
     */
    function keepInView(centre: number, size: number, room: number): number {
        const shown = size * zoom + margin * 2;
        if (shown <= room) return size / 2;
        const reach = (room / 2 - margin) / zoom;
        return Math.min(size - reach, Math.max(reach, centre));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How close to the least or most zoom counts as there, in pixels, so a zoom worked out with rounding errors still counts. */
const ZOOM_SLACK = 0.01;
