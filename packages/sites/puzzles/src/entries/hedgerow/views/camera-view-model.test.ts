import { describe, expect, it } from 'vitest';
import { createCameraViewModel } from './camera-view-model';

// A window 400 by 300 pixels, with a margin of 10, showing a square at 50 pixels at most.

describe('CameraViewModel', () => {
    it('fits a grid into the window, centred, as big as it goes, but no bigger than the most it shows a square at', () => {
        const camera = createCameraViewModel({ width: 400, height: 300, margin: 10, mostZoom: 50 });
        camera.fit(28, 20);
        expect([camera.zoom, camera.centreX, camera.centreY]).toEqual([10, 10, 14]);
        expect([camera.toWindowX(0), camera.toWindowY(28)]).toEqual([100, 290]);
        camera.fit(4, 4);
        expect(camera.zoom).toBe(50);
    });
});
