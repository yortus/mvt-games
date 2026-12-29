import { Container, Graphics, Mesh, MeshGeometry, Texture } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { type SnowflakeModel, TRIANGLE_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SnowflakeViewBindings {
    /** A fixed value. The view reads nearly all of it. */
    readonly model: SnowflakeModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws the snowflake with smaller copies of itself inside it, on a winter
 * evening's sky. A copy a little over half as big, turned by a twelfth of a
 * turn, touches the edge of the one that it's inside.
 */
export function SnowflakeView({ model, width, height }: SnowflakeViewBindings): Container {
    const geometry = new MeshGeometry({
        positions: new Float32Array(model.corners),
        uvs: new Float32Array(TRIANGLE_COUNT * 6),
        indices: Uint32Array.from({ length: TRIANGLE_COUNT * 3 }, (_, i) => i),
    });
    const radius = Math.min(width, height) * 0.42;
    const flakes = SHADES.map((tint, i) => new Mesh({
        geometry, texture: Texture.WHITE, tint, rotation: (i * Math.PI) / 6, scale: 3 ** (-i / 2),
    }));
    // The model's y points up
    const flake = new Container({ children: flakes, x: width / 2, y: height / 2, scale: { x: radius, y: -radius } });
    const view = new Container({ children: [createSky(width, height), flake] });
    let drawnVersion = model.version;
    setRefresh(view, () => {
        flake.rotation = model.turn;
        if (model.version === drawnVersion) return;
        drawnVersion = model.version;
        geometry.positions.set(model.corners);
        geometry.getBuffer('aPosition').update();
    });
    view.on('destroyed', () => geometry.destroy(true));
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The flakes' colours, from the largest to the smallest. */
const SHADES = [0xe6f1f8, 0x9cc3e0, 0x4b83b9, 0x1f4a80, 0x9cc3e0, 0xe6f1f8];

/** Draws a dark sky, a little lighter round the flake. */
function createSky(width: number, height: number): Graphics {
    const sky = new Graphics().rect(0, 0, width, height).fill(0x0c1730);
    const rings = 24;
    for (let i = 0; i < rings; i++) sky.circle(width / 2, height / 2, (Math.min(width, height) / 2) * (1 - i / rings)).fill({ color: 0x3a6aa8, alpha: 0.022 });
    return sky;
}
