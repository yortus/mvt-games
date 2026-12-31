/** @jsxImportSource @mvtjs/pixi-3d */

import { type BaseMaterial3D, type Container3D, FlatMaterial, type Geometry3D, Material3D, PlaneGeometry } from '@pixi/3d';
import { Matrix } from 'pixi.js';
import { type Block, type BlockLook, BLOCKS, CURVED_CEILINGS, listBoxes, RIBS, ROOM_PLANS, type RoomId } from '../data';
import { createBlocksGeometry, type Surroundings } from './blocks-geometry';
import { createCurvedCeilingsGeometry } from './curved-ceiling-geometry';
import { createMeshParts } from './mesh-parts';
import { createBoxFinder } from './openness';
import { createOakTexture, createStoneTexture, OAK_TILE, STONE_TILE } from './surface-textures';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BuildingViewBindings {
    /** Whether any of `rooms` is shown. */
    readonly isAnyRoomShown: (rooms: readonly RoomId[]) => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The museum's floors, walls, stairs, doors and roof, and the lamps in its ceilings. Parts that look alike and show together draw as one mesh. */
export function BuildingView({ isAnyRoomShown }: BuildingViewBindings): Container3D {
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
    const parts = createParts();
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

/** What is too thin or too clear for a soft shade to show on it. Its material doesn't read vertex colours. */
const UNSHADED_LOOKS: readonly BlockLook[] = ['steel', 'glass', 'pane', 'pool', 'glow', 'neon'];
const LOOKS_WITHOUT_SHADOW: readonly BlockLook[] = ['glass', 'pane', 'pool', 'glow', 'neon'];
/** What keeps hardly any light off the walls beside it: what's clear, and what's thin or stands only a little way out. */
const LOOKS_THAT_LET_LIGHT_PAST: readonly BlockLook[] = ['glass', 'pane', 'pool', 'glow', 'neon', 'hidden', 'steel', 'trim', 'skirting'];

/** What looks alike and shows in the same rooms, as one geometry. */
interface BuildingPart {
    readonly look: Exclude<BlockLook, 'hidden'>;
    readonly rooms: readonly RoomId[];
    readonly geometry: Geometry3D;
}

function createParts(): BuildingPart[] {
    const blocks = BLOCKS.filter((block) => !LOOKS_THAT_LET_LIGHT_PAST.includes(block.look));
    const surroundings: Surroundings = { blocks, listBoxesNear: createBoxFinder(blocks.flatMap(listBoxes)) };
    const parts: BuildingPart[] = [];
    for (const group of groupByLook(BLOCKS)) {
        const { look, rooms } = group[0];
        if (look !== 'hidden') parts.push({ look, rooms, geometry: createBlocksGeometry(group, UNSHADED_LOOKS.includes(look) ? undefined : surroundings) });
    }
    for (const group of groupByLook(CURVED_CEILINGS)) {
        const { look, rooms } = group[0];
        if (look !== 'hidden') parts.push({ look, rooms, geometry: createCurvedCeilingsGeometry(group, surroundings.listBoxesNear) });
    }
    for (const group of groupByLook(RIBS.map((rib) => ({ ...rib, look: 'steel' as const })))) {
        const bars = createMeshParts();
        for (const { points, radius } of group) {
            for (let i = 1; i < points.length; i++) bars.addTube(points[i - 1], points[i], radius, [1, 1, 1]);
        }
        parts.push({ look: 'steel', rooms: group[0].rooms, geometry: bars.createGeometry() });
    }
    return parts;
}

function groupByLook<T extends Pick<Block, 'look' | 'rooms'>>(things: readonly T[]): T[][] {
    const groups = new Map<string, T[]>();
    for (const thing of things) {
        const key = `${thing.look} ${thing.rooms.join(' ')}`;
        const group = groups.get(key);
        if (group === undefined) groups.set(key, [thing]);
        else group.push(thing);
    }
    return [...groups.values()];
}
