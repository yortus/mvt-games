declare const __BADGE_COLOUR__: string;

/** Draws a badge, which is a plain rectangle, on a canvas of its own. */
export function drawBadge(width: number, height: number): OffscreenCanvas {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (context === null) throw new Error("The browser didn't return a 2D context.");
    context.fillStyle = __BADGE_COLOUR__;
    context.fillRect(4, 4, width - 8, height - 8);
    return canvas;
}
