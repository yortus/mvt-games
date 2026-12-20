import { describe, expect, it } from 'vitest';
import { createCameraViewModel } from './camera-view-model';

// A window 400 by 300 pixels, with a margin of 10, zoomed to 50 pixels a square at most.

describe('CameraViewModel', () => {
    it('fits a paddock into the window, centred, and won\'t zoom one that fits only bigger than the most zoom', () => {
        const camera = createCamera();
        camera.fit(28, 20);
        expect([camera.zoom, camera.centreX, camera.centreY]).toEqual([10, 10, 14]);
        expect([camera.canZoomIn, camera.canZoomOut]).toEqual([true, false]);
        camera.fit(4, 4);
        expect(camera.zoom).toBe(50);
        expect([camera.canZoomIn, camera.canZoomOut]).toEqual([false, false]);
    });

    it('zooms about a point, keeping that point on the paddock where it is in the window, between the least and most zoom', () => {
        const camera = createCamera();
        camera.fit(28, 20);
        // Not too near the paddock's edge, which is kept in view first
        const x = camera.toPaddockX(250);
        const y = camera.toPaddockY(180);
        camera.zoomAt(4, 250, 180);
        expect(camera.zoom).toBe(40);
        expect([camera.toWindowX(x), camera.toWindowY(y)]).toEqual([250, 180]);
        camera.zoomAt(100, 300, 100);
        expect(camera.zoom).toBe(50);
        camera.zoomAt(0.01, 300, 100);
        expect([camera.zoom, camera.centreX, camera.centreY]).toEqual([10, 10, 14]);
    });

    it('moves the paddock no further than its margin from the window\'s edges', () => {
        const camera = createCamera();
        camera.fit(28, 20);
        camera.zoomAt(5, 200, 150);
        camera.panBy(10000, 10000);
        expect([camera.toWindowX(0), camera.toWindowY(0)]).toEqual([10, 10]);
        camera.panBy(-20000, -20000);
        expect([camera.toWindowX(20), camera.toWindowY(28)]).toEqual([390, 290]);
    });
});

function createCamera() {
    return createCameraViewModel({ width: 400, height: 300, margin: 10, mostZoom: 50 });
}
