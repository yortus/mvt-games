/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, FlatMaterial, PlaneGeometry, type Pointer3DEvent } from '@pixi/3d';
import type { Texture } from 'pixi.js';
import type { LinkState } from '../models';
import { createLinkPlateTexture } from './link-plate-texture';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

/** What every plate that copies a link is made of. They all look the same, so they share it. */
export interface LinkPlates {
    readonly plane: PlaneGeometry;
    readonly materialFor: (state: LinkState, isDark: boolean) => FlatMaterial;
    /** Everything that they're made of, for a view to own. */
    readonly resources: readonly (PlaneGeometry | FlatMaterial | Texture)[];
}

export const LINK_PLATE_WIDTH = 0.34;
export const LINK_PLATE_HEIGHT = 0.08;
/** How far under an artwork's controls its plate is. */
export const LINK_PLATE_GAP = 0.05;

export function createLinkPlates(): LinkPlates {
    const plane = new PlaneGeometry({ width: LINK_PLATE_WIDTH, height: LINK_PLATE_HEIGHT, flipV: true });
    const resources: (PlaneGeometry | FlatMaterial | Texture)[] = [plane];
    const light = createMaterials(false);
    const dark = createMaterials(true);
    return { plane, materialFor: (state, isDark) => (isDark ? dark : light)[state], resources };

    function createMaterials(isDark: boolean): Record<LinkState, FlatMaterial> {
        return { 'not-copied': createMaterial('not-copied', isDark), 'copied': createMaterial('copied', isDark), 'in-address-bar': createMaterial('in-address-bar', isDark) };
    }

    function createMaterial(state: LinkState, isDark: boolean): FlatMaterial {
        const texture = createLinkPlateTexture({ text: TEXTS[state], width: LINK_PLATE_WIDTH, height: LINK_PLATE_HEIGHT, isDark });
        const material = new FlatMaterial({ baseColorTexture: texture, extraBits: [UNDO_ACES_BIT] });
        resources.push(texture, material);
        return material;
    }
}

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LinkPlateViewBindings {
    readonly plates: LinkPlates;
    /** The plate's middle, on a wall that faces +z. */
    readonly x: number;
    readonly y: number;
    readonly z: number;
    /** How large it is, beside a label's own. Defaults to 1. */
    readonly scale?: number;
    /** Whether it's a dark plate, for a dark room. */
    readonly isDark: boolean;
    readonly state: () => LinkState;
    /** Whether the visitor is close enough to press it. */
    readonly isUsable: () => boolean;
    readonly onPressed: () => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A small plate on the wall that copies a link to what it's under. It says so for a while after. */
export function LinkPlateView({ plates, x, y, z, scale = 1, isDark, state, isUsable, onPressed }: LinkPlateViewBindings): Container3D {
    return (
        <mesh
            geometry={plates.plane}
            material={plates.materialFor('not-copied', isDark)}
            castShadow={false}
            x={x}
            y={y}
            z={z}
            scale={scale}
            cursor="pointer"
            onRefresh={(plate) => {
                const material = plates.materialFor(state(), isDark);
                if (plate.material !== material) plate.material = material;
                const mode = isUsable() ? 'static' : 'none';
                if (plate.eventMode !== mode) plate.eventMode = mode;
            }}
            ref={(plate) => {
                // The press stops here, so it doesn't look round too
                plate.on('pointerdown', (e: Pointer3DEvent) => {
                    if (e.button === 0) e.stopPropagation();
                });
                // The link is copied as the button is let go, since browsers allow it only after a whole tap
                plate.on('pointertap', (e: Pointer3DEvent) => {
                    if (e.button === 0) onPressed();
                });
            }}
        />
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const TEXTS: Readonly<Record<LinkState, string>> = {
    'not-copied': 'Copy link',
    'copied': 'Link copied',
    'in-address-bar': 'In address bar',
};
