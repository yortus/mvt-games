/** @jsxImportSource @mvtjs/pixi-3d */

import { type BaseMaterial3D, type Container3D, FlatMaterial, Material3D, PlaneGeometry } from '@pixi/3d';
import { Matrix } from 'pixi.js';
import { type BlockLook, ROOM_PLANS, type RoomId } from '../data';
import { createBuildingParts } from './building-parts';
import { createOakTexture, createStoneTexture, OAK_TILE, STONE_TILE } from './surface-textures';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BuildingViewBindings {
    /** The building's soft shade, as the museum's build worked it out. Without it, the view works it out. */
    readonly shades?: Uint8Array;
    /** Whether any of `rooms` is shown. */
    readonly isAnyRoomShown: (rooms: readonly RoomId[]) => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The museum's floors, walls, stairs, doors and roof, and the lamps in its ceilings. Parts that look alike and show together draw as one mesh. */
export function BuildingView({ shades, isAnyRoomShown }: BuildingViewBindings): Container3D {
    const stoneTexture = createStoneTexture();
    const oakTexture = createOakTexture();
    const vertexColors = true;
    const materials: Readonly<Record<Exclude<BlockLook, 'hidden'>, BaseMaterial3D>> = {
        plaster: new Material3D({ baseColor: 0xf6f3ed, roughness: 0.95, vertexColors }),
        green: new Material3D({ baseColor: 0x56705f, roughness: 0.95, vertexColors }),
        skirting: new Material3D({ baseColor: 0x9a968e, roughness: 0.7, vertexColors }),
        trim: new Material3D({ baseColor: 0xdedad2, roughness: 0.6, vertexColors }),
        stone: new Material3D({
            baseColorTexture: stoneTexture, uvTransform: new Matrix().scale(1 / STONE_TILE, 1 / STONE_TILE), roughness: 0.45, vertexColors,
        }),
        oak: new Material3D({ baseColorTexture: oakTexture, uvTransform: new Matrix().scale(1 / OAK_TILE, 1 / OAK_TILE), roughness: 0.5, vertexColors }),
        timber: new Material3D({ baseColor: 0xc89a62, roughness: 0.5, vertexColors }),
        dark: new Material3D({ baseColor: 0x23222a, roughness: 0.6, vertexColors }),
        night: new Material3D({ baseColor: 0x3b3e5c, roughness: 0.9, vertexColors }),
        wine: new Material3D({ baseColor: 0x6a3441, roughness: 0.95, vertexColors }),
        petrol: new Material3D({ baseColor: 0x2c5560, roughness: 0.95, vertexColors }),
        terracotta: new Material3D({ baseColor: 0xa8624a, roughness: 0.95, vertexColors }),
        ochre: new Material3D({ baseColor: 0xb98a3c, roughness: 0.95, vertexColors }),
        velvet: new Material3D({ baseColor: 0x8c2233, roughness: 1, vertexColors }),
        slate: new Material3D({ baseColor: 0x3a3b42, roughness: 0.55, vertexColors }),
        pool: new Material3D({ baseColor: 0x101118, roughness: 0.3, alpha: 0.6, alphaMode: 'blend' }),
        soil: new Material3D({ baseColor: 0x4a3626, roughness: 1, vertexColors }),
        steel: new Material3D({ baseColor: 0x5b5f64, roughness: 0.4, metallic: 0.3 }),
        glass: new Material3D({ baseColor: 0xdcefee, roughness: 0.08, alpha: 0.16, alphaMode: 'blend' }),
        pane: new Material3D({ baseColor: 0xbfe3dc, roughness: 0.12, alpha: 0.3, alphaMode: 'blend' }),
        glow: new FlatMaterial({ baseColor: 0xfffaf0, extraBits: [UNDO_ACES_BIT] }),
        neon: new FlatMaterial({ baseColor: 0x3f9fb4, extraBits: [UNDO_ACES_BIT] }),
    };
    const parts = createBuildingParts(shades);
    const panels = ROOM_PLANS.flatMap((plan) => plan.ceilingPanels.map((panel) => ({
        ...panel, rooms: [plan.room.id], geometry: new PlaneGeometry({ width: panel.sizeX, height: panel.sizeZ }),
    })));

    return (
        <group
            owns={[
                stoneTexture, oakTexture, ...Object.values(materials), ...parts.map((part) => part.geometry), ...panels.map((panel) => panel.geometry),
            ]}
        >
            {parts.map((part) => (
                <mesh
                    geometry={part.geometry}
                    material={materials[part.look]}
                    castShadow={!LOOKS_WITHOUT_SHADOW.includes(part.look)}
                    visible={() => isAnyRoomShown(part.rooms)}
                />
            ))}
            {/* A plane faces +z, so each panel is turned to face down */}
            {panels.map((panel) => (
                <mesh
                    geometry={panel.geometry}
                    material={materials.glow}
                    castShadow={false}
                    x={panel.x}
                    y={panel.ceiling - 0.01}
                    z={panel.z}
                    rotationX={Math.PI / 2}
                    visible={() => isAnyRoomShown(panel.rooms)}
                />
            ))}
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LOOKS_WITHOUT_SHADOW: readonly BlockLook[] = ['glass', 'pane', 'pool', 'glow', 'neon'];
