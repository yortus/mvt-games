import { Camera3D, Container3D } from '@pixi/3d';
import { Container } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { refreshView, setRefresh } from '@mvtjs/utils';
import { ScreenAnchorView } from './screen-anchor-view';
import { Scene3DView } from './scene-3d-view';

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ScreenAnchorView', () => {
    it('sits over its point as this frame\'s camera sees it, and hides while the point is behind the camera', () => {
        const point = { x: 0, y: 0, z: 0 };
        const { stage, camera, anchor } = createScene(() => point);

        refreshView(stage);
        // The middle of a 200 by 100 view placed at (50, 20)
        expect(anchor.x).toBeCloseTo(150);
        expect(anchor.y).toBeCloseTo(70);
        expect(anchor.visible).toBe(true);

        // The anchor is placed after the scene refreshes, so it follows a camera that moved in the same refresh
        let cameraX = 0;
        moveCameraInRefresh(camera, () => cameraX);
        cameraX = 4;
        refreshView(stage);
        expect(anchor.x).toBeLessThan(150);

        point.z = 20;
        refreshView(stage);
        expect(anchor.visible).toBe(false);
    });

    it('leaves its point unread while it is out of the scene\'s tree, as in a list\'s slot past the list\'s end', () => {
        let reads = 0;
        const { stage, anchor } = createScene(() => {
            reads++;
            return { x: 0, y: 0, z: 0 };
        });
        // A slot holding the anchor, as a list builds it, detached from the stage with the anchor still inside
        const slot = new Container();
        slot.addChild(anchor);
        stage.addChild(slot);
        refreshView(stage);
        expect(reads).toBe(1);

        stage.removeChild(slot);
        refreshView(stage);
        expect(reads).toBe(1);
    });

    it('leaves its point unread in the frame a list drops its slot, though the scene refreshes before the list', () => {
        // A list of one robot, after the scene in the tree, whose slot holds an anchor following the robot
        const robots: { x: number; y: number; z: number }[] = [{ x: 0, y: 0, z: 0 }];
        const { stage, anchor } = createScene(() => {
            if (robots.length === 0) throw new Error('read a point the list has dropped');
            return robots[0];
        });
        const list = new Container();
        const slot = new Container();
        stage.removeChild(anchor);
        slot.addChild(anchor);
        list.addChild(slot);
        stage.addChild(list);
        // As a list does, it drops the slot past its end in its own refresh
        setRefresh(list, () => {
            if (robots.length === 0 && slot.parent !== null) list.removeChild(slot);
        });
        refreshView(stage);
        expect(anchor.x).toBeCloseTo(150);

        robots.length = 0;
        expect(() => refreshView(stage)).not.toThrow();
    });

    it('follows this frame\'s camera when it comes before the scene in the tree, as well as after it', () => {
        const point = { x: 0, y: 0, z: 0 };
        const { stage, camera, anchor } = createScene(() => point);
        stage.removeChild(anchor);
        stage.addChildAt(anchor, 0);
        let cameraX = 0;
        moveCameraInRefresh(camera, () => cameraX);
        refreshView(stage);
        expect(anchor.x).toBeCloseTo(150);
        cameraX = 4;
        refreshView(stage);
        expect(anchor.x).toBeLessThan(150);
    });

    it('leaves its own refresh step free for the caller', () => {
        const point = { x: 0, y: 0, z: 0 };
        const { stage, anchor } = createScene(() => point);
        let refreshes = 0;
        setRefresh(anchor, () => {
            refreshes++;
        });
        refreshView(stage);
        expect(refreshes).toBe(1);
        expect(anchor.x).toBeCloseTo(150);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createScene(point: () => { x: number; y: number; z: number }) {
    const camera = new Camera3D({ z: 10 });
    const scene = new Container3D({ children: [camera] });
    const view = Scene3DView({ scene, width: 200, height: 100 });
    view.position.set(50, 20);
    const anchor = ScreenAnchorView({ scene: view, point, content: new Container() });
    const stage = new Container({ children: [view, anchor] });
    return { stage, camera, anchor };
}

/** Moves the camera along x from a node in the scene, in the scene's refresh, as a camera view does. */
function moveCameraInRefresh(camera: Camera3D, x: () => number): void {
    const mover = new Container3D();
    camera.parent?.addChild(mover);
    setRefresh(mover, () => {
        camera.x = x();
    });
}
