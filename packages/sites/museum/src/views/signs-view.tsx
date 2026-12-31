/** @jsxImportSource @mvtjs/pixi-3d */

import { type Container3D, FlatMaterial, Material3D, PlaneGeometry } from '@pixi/3d';
import { DOORWAYS, MUSEUM_NAME_LINES, NAME_SIGN, ROOM_PLANS, type RoomId, type WallText } from '../data';
import { createLabelTexture } from './label-texture';
import { createLettersTexture } from './letters-texture';
import { UNDO_ACES_BIT } from './undo-aces-bit';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SignsViewBindings {
    /** Whether any of `rooms` is shown. */
    readonly isAnyRoomShown: (rooms: readonly RoomId[]) => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** The museum's name behind the desk, each gallery's name over its doorway, the letters that point the way, and the words on the walls. */
export function SignsView({ isAnyRoomShown }: SignsViewBindings): Container3D {
    return (
        <group>
            {MUSEUM_NAME_LINES.map((line, index) => (
                <LettersView
                    text={line.toUpperCase()}
                    size={NAME_SIZE}
                    x={NAME_SIGN.x}
                    y={NAME_SIGN.y - index * NAME_SIZE * 1.25}
                    z={NAME_SIGN.z}
                    facing={NAME_SIGN.facing}
                    isShown={() => isAnyRoomShown(ENTRANCE)}
                />
            ))}
            {DOORWAYS.filter((doorway) => doorway.hasNameOver).map((doorway) => (
                <LettersView
                    text={doorway.gallery}
                    size={0.3}
                    x={doorway.x}
                    y={doorway.floor + doorway.height + 0.32}
                    z={doorway.z}
                    facing={doorway.facing}
                    wallRadius={doorway.wall?.isOnLowSide === false ? doorway.wall.frame.radius : undefined}
                    isShown={() => isAnyRoomShown(doorway.rooms)}
                />
            ))}
            {ROOM_PLANS.flatMap(({ room, directions = [] }) => {
                const rooms = [room.id];
                return directions.map((direction) => <LettersView {...direction} isShown={() => isAnyRoomShown(rooms)} />);
            })}
            {ROOM_PLANS.flatMap(({ room, wallTexts = [] }) => {
                const rooms = [room.id];
                return wallTexts.map((wallText) => <WallTextView wallText={wallText} isShown={() => isAnyRoomShown(rooms)} />);
            })}
        </group>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const ENTRANCE: readonly RoomId[] = ['entrance'];
/** How tall the letters of the museum's name are, in metres. */
const NAME_SIZE = 0.29;
/** How far out from its wall a sign is, so that the wall never shows through it from far away. */
const STANDOFF = 0.012;

interface LettersViewBindings {
    readonly text: string;
    /** How tall the letters are, in metres. */
    readonly size: number;
    /** The middle of the letters, on the face of a wall, and the way the wall faces. */
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly facing: number;
    /** The radius of the wall, for letters on the inside of a round one. Defaults to a straight wall. */
    readonly wallRadius?: number;
    readonly isShown: () => boolean;
}

/** A line of letters on a wall. */
function LettersView({ text, size, x, y, z, facing, wallRadius = Infinity, isShown }: LettersViewBindings): Container3D {
    const { texture, width, height } = createLettersTexture({ text, size });
    const plane = new PlaneGeometry({ width, height, flipV: true });
    // The letters are flat, so on the inside of a round wall they stand out by enough for the first and the last to be clear of it
    const out = STANDOFF + (wallRadius === Infinity ? 0 : wallRadius - Math.sqrt(wallRadius ** 2 - (width / 2) ** 2));
    const material = new Material3D({ baseColorTexture: texture, roughness: 0.8, alphaMode: 'blend' });
    return (
        <mesh
            geometry={plane}
            material={material}
            castShadow={false}
            x={x + Math.cos(facing) * out}
            y={y}
            z={z + Math.sin(facing) * out}
            rotationY={Math.PI / 2 - facing}
            visible={isShown}
            owns={[texture, plane, material]}
        />
    );
}

interface WallTextViewBindings {
    readonly wallText: WallText;
    readonly isShown: () => boolean;
}

/** A panel of large print, which the visitor can read as they walk past. */
function WallTextView({ wallText, isShown }: WallTextViewBindings): Container3D {
    const { title, text, x, y, z, facing, width, isDark = false } = wallText;
    // Drawn at a label's size, and then enlarged, so it can be read from a few steps away
    const panel = createLabelTexture({ title, description: text, width: 0.7, isDark });
    const plane = new PlaneGeometry({ width, height: (panel.height / panel.width) * width, flipV: true });
    const material = new FlatMaterial({ baseColorTexture: panel.texture, extraBits: [UNDO_ACES_BIT] });
    return (
        <mesh
            geometry={plane}
            material={material}
            castShadow={false}
            x={x + Math.cos(facing) * STANDOFF}
            y={y}
            z={z + Math.sin(facing) * STANDOFF}
            rotationY={Math.PI / 2 - facing}
            visible={isShown}
            owns={[panel.texture, plane, material]}
        />
    );
}
