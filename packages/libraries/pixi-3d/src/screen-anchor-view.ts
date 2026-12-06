import type { View3D } from '@pixi/3d';
import { Container, Point } from 'pixi.js';
import { setRefresh } from '@mvtjs/utils';
import type { Vector3Like } from './jsx';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ScreenAnchorViewBindings {
    /** The 3D scene that the point is in, which is the `View3D` that a `Scene3DView` returns. */
    readonly scene: View3D;
    /** The point to follow, in the scene's coordinates, such as a boss's position in the model. Read every frame. */
    readonly point: () => Vector3Like;
    /** The 2D view placed over the point, such as a name tag, with its own origin on the point. */
    readonly content: Container;
    /** Whether the content shows while its point is in front of the camera. If this is absent, the content always shows. */
    readonly isVisible?: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Places a 2D view over a point in a 3D scene, such as a name tag over a
 * car, or a marker over a goal. It's a Pixi container, so it stays crisp at
 * any distance. It draws over the scene, so walls never hide it. Put it in
 * the 2D tree after the scene, so it draws on top.
 *
 * Its position depends on where the camera is in this frame, which the
 * scene's views move as the scene refreshes. `refreshView` doesn't
 * guarantee an order among siblings, so the anchor may refresh before its
 * scene or after it. So it's placed twice. It reads its point, and whether
 * it shows, in its own refresh step, and places itself with the camera as
 * it is then. Its `Scene3DView` places it again, with the point it read,
 * right after refreshing the scene. Whichever comes last uses this frame's
 * camera.
 *
 * Its point is read only in its own refresh step, which runs after every
 * view above it has refreshed, and only while it's in its scene's tree. So
 * an anchor in a list's slot past the list's end is never asked for its
 * point once the list has dropped what it followed, even in the frame the
 * list shrinks, when the scene may refresh before the list does. It's
 * hidden while its point is behind the camera.
 * The anchor's own refresh step is free for the caller's use: the placing
 * is done by a node inside it.
 */
export function ScreenAnchorView(bindings: ScreenAnchorViewBindings): Container {
    const { scene, point, content, isVisible } = bindings;
    const anchor = new Container();
    // An empty node that refreshes after the anchor, and after any refresh step the caller sets on it, to place it
    const placer = new Container();
    anchor.addChild(placer, content);
    const placed: PlacedAnchor = { anchor, isRead: false, isWanted: false, point: { x: 0, y: 0, z: 0 } };
    let anchors = anchorsByScene.get(scene);
    if (anchors === undefined) {
        anchors = [];
        anchorsByScene.set(scene, anchors);
    }
    anchors.push(placed);
    setRefresh(placer, () => {
        // Taken out of the scene's tree earlier in this refresh, as by a list dropping its slot, which leaves the nodes
        // inside the slot still to be refreshed. What it followed may be gone, so its point isn't read
        if (findRoot(anchor) !== findRoot(scene)) return;
        placed.isWanted = isVisible === undefined || isVisible();
        if (placed.isWanted) {
            const { x, y, z } = point();
            placed.point.x = x;
            placed.point.y = y;
            placed.point.z = z;
        }
        placed.isRead = true;
        placeAnchor(scene, placed);
    });
    anchor.on('destroyed', () => {
        const list = anchorsByScene.get(scene);
        const index = list?.indexOf(placed) ?? -1;
        if (index >= 0) list?.splice(index, 1);
    });
    return anchor;
}

/**
 * Places each anchor registered with a scene over the point it last read,
 * as the scene's camera now sees it. A `Scene3DView` calls it from its
 * refresh step, after refreshing its scene. It never reads an anchor's
 * point itself: the anchor does that in its own refresh step.
 */
export function placeScreenAnchors(scene: View3D): void {
    const anchors = anchorsByScene.get(scene);
    if (anchors === undefined) return;
    const root = findRoot(scene);
    for (let i = 0; i < anchors.length; i++) {
        const placed = anchors[i];
        // An anchor taken out of the scene's tree, such as one in a list's slot past the list's end, is kept for when
        // it comes back, but it isn't placed. Nor is one that hasn't read its point yet
        if (!placed.isRead || findRoot(placed.anchor) !== root) continue;
        placeAnchor(scene, placed);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Places `placed`'s anchor over the point it last read, as `scene`'s camera now sees it, or hides it. */
function placeAnchor(scene: View3D, placed: PlacedAnchor): void {
    const { anchor } = placed;
    // PixiJS 3D returns `null` for a point behind the camera
    const onScreen = placed.isWanted ? scene.worldToScreen(placed.point, projected) ?? undefined : undefined;
    const parent = anchor.parent ?? undefined;
    anchor.visible = onScreen !== undefined;
    if (onScreen === undefined || parent === undefined) return;
    parent.toLocal(onScreen, undefined, local);
    anchor.position.copyFrom(local);
}

/** The top of the tree that `node` is in: the stage, for a node on one. */
function findRoot(node: Container): Container {
    let top = node;
    while (top.parent !== null) top = top.parent;
    return top;
}

/** An anchor, the point it read in its last refresh, and whether it wanted showing then. */
interface PlacedAnchor {
    readonly anchor: Container;
    isRead: boolean;
    isWanted: boolean;
    readonly point: { x: number; y: number; z: number };
}

/** Each scene's anchors, in the order they were made. */
const anchorsByScene = new WeakMap<View3D, PlacedAnchor[]>();

/** Reused for every anchor, so placing them doesn't allocate. */
const projected = new Point();
const local = new Point();
