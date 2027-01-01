import { View3D } from '@pixi/3d';
import { Container } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { refreshView, setRefresh, setUpdate, updateView } from '@mvtjs/utils';
import { connectScene } from './connect-scene';
import { destroyAndFindLeaks } from './destroy-and-find-leaks';
import { ScreenView } from './screen-view';

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

// These tests run in Node, without a renderer, so the texture itself isn't
// drawn. A visual test of a view that holds a screen checks the drawing.
describe('ScreenView', () => {
    it('updates and refreshes its content along with the stage that holds its scene', () => {
        const board = new Container();
        const deltas: number[] = [];
        let refreshes = 0;
        setUpdate(board, (deltaMs) => void deltas.push(deltaMs));
        setRefresh(board, () => void refreshes++);
        const view = connectScene(new View3D());
        view.root.addChild(ScreenView({ content: board, contentWidth: 16, contentHeight: 16, width: 2, height: 2 }));
        const stage = new Container({ children: [view] });

        updateView(stage, 16);
        refreshView(stage);

        expect(deltas).toEqual([16]);
        expect(refreshes).toBe(1);
    });

    it('leaves its content alone while it is not live, but for one refresh, so it is never blank', () => {
        const board = new Container();
        let updates = 0;
        let refreshes = 0;
        setUpdate(board, () => void updates++);
        setRefresh(board, () => void refreshes++);
        const view = connectScene(new View3D());
        let isLive = false;
        view.root.addChild(ScreenView({ content: board, contentWidth: 16, contentHeight: 16, width: 2, height: 2, isLive: () => isLive }));
        const stage = new Container({ children: [view] });

        for (let i = 0; i < 3; i++) {
            updateView(stage, 16);
            refreshView(stage);
        }
        expect([updates, refreshes]).toEqual([0, 1]);

        isLive = true;
        updateView(stage, 16);
        refreshView(stage);
        expect([updates, refreshes]).toEqual([1, 2]);
    });

    it('moves its content in fewer, longer steps with a shortest time between pictures', () => {
        const board = new Container();
        const deltas: number[] = [];
        let refreshes = 0;
        setUpdate(board, (deltaMs) => void deltas.push(deltaMs));
        setRefresh(board, () => void refreshes++);
        const view = connectScene(new View3D());
        view.root.addChild(ScreenView({ content: board, contentWidth: 16, contentHeight: 16, width: 2, height: 2, minFrameMs: 50 }));
        const stage = new Container({ children: [view] });

        for (let i = 0; i < 6; i++) {
            updateView(stage, 16);
            refreshView(stage);
        }
        expect(deltas).toEqual([48, 48]);
        // The first is before it has moved, so the screen is never blank
        expect(refreshes).toBe(3);
    });

    it('destroys its content, and frees its plane, material and texture, when it is destroyed', () => {
        const board = new Container();
        const screen = ScreenView({ content: board, contentWidth: 16, contentHeight: 16, width: 2, height: 2, isLit: true });

        expect(destroyAndFindLeaks(screen)).toEqual([]);
        expect(board.destroyed).toBe(true);
    });
});
