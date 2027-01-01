/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, CubeGeometry, FlatMaterial, Material3D, PlaneGeometry } from '@pixi/3d';
import { CARD_HEIGHT, CARD_LEAN, ROOM_PLANS, type RoomId, type SculptureLabel } from '../data';
import { createLabelTexture } from './label-texture';
import { MadeWhenSeenView } from './made-when-seen-view';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SculptureLabelsViewBindings {
    /** Whether any of `rooms` is shown. */
    readonly isAnyRoomShown: (rooms: readonly RoomId[]) => boolean;
    /** Whether to make something now that's in any of `rooms`, if it isn't made yet. */
    readonly canMake: (rooms: readonly RoomId[]) => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The sculptures' labels: small cards that lean back on their stands. The stands are part of the building. */
export function SculptureLabelsView({ isAnyRoomShown, canMake }: SculptureLabelsViewBindings): Container3D {
    const steel = new Material3D({ baseColor: 0x3a3d42, roughness: 0.5 });
    return (
        <group owns={[steel]}>
            {ROOM_PLANS.flatMap(({ room, sculptureLabels = [] }) => {
                const rooms = [room.id];
                return sculptureLabels.map((label) => (
                    <MadeWhenSeenView canMake={() => canMake(rooms)} make={() => <LabelCardView label={label} steel={steel} isShown={() => isAnyRoomShown(rooms)} />} />
                ));
            })}
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const CARD_WIDTH = 0.46;
/** How wide the card is drawn, before it's shrunk to its own width. Its letters are smaller than a picture's label has, since it's read from closer. */
const DRAWN_WIDTH = 0.64;
const TRAY_THICKNESS = 0.008;
/** How far the steel tray shows round the card. */
const TRAY_EDGE = 0.006;

interface LabelCardViewBindings {
    readonly label: SculptureLabel;
    /** The tray's material, which its parent owns. */
    readonly steel: Material3D;
    readonly isShown: () => boolean;
}

/** One card, in a thin steel tray. It's drawn unlit, as the labels on the walls are, so its letters are always clear. */
function LabelCardView({ label: { title, text, x, z, floor, facing, isDark = false }, steel, isShown }: LabelCardViewBindings): Container3D {
    const { texture, width, height } = createLabelTexture({ title, description: text, width: DRAWN_WIDTH, isDark });
    const cardHeight = (height / width) * CARD_WIDTH;
    const plane = new PlaneGeometry({ width: CARD_WIDTH, height: cardHeight, flipV: true });
    const tray = new CubeGeometry({ width: CARD_WIDTH + 2 * TRAY_EDGE, height: cardHeight + 2 * TRAY_EDGE, depth: TRAY_THICKNESS });
    const material = new FlatMaterial({ baseColorTexture: texture, extraBits: [UNDO_ACES_BIT] });
    return (
        <group x={x} y={floor + CARD_HEIGHT} z={z} rotationY={Math.PI / 2 - facing} visible={isShown} owns={[texture, plane, tray, material]}>
            <group rotationX={-CARD_LEAN}>
                <mesh geometry={tray} material={steel} castShadow={false} z={TRAY_THICKNESS / 2} />
                <mesh geometry={plane} material={material} castShadow={false} z={TRAY_THICKNESS + 0.002} />
            </group>
        </group>
    );
}
