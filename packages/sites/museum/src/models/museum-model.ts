import { createRandom, type Random } from '@mvtjs/game-kit/random';
import { createWalkerModel, type Stand, type Strafing, type Walking } from '@mvtjs/site-kit/showcase';
import type { Visit, VisitorPlace } from '../artworks';
import {
    ARTWORK_PACE, type ArtworkPace, EYE_HEIGHT, type FloorLook, FLOORS, type FloorSpot, HEAD_HEIGHT, HUNG_ARTWORKS, type HungArtwork, LAST_TICKET, OBSTACLES, PENDULUM_ROW_SPOT, REACH, ROOM_PLANS, type RoomId, START, STEP_MS,
    STEP_OVER_HEIGHT, TWO_SHADOWS_SPOT, VISITOR_RADIUS, WALK_SPEED, WALKING_STRIDE, SPRINT_SPEED, SPRINTING_STRIDE, LONGEST_MOVE, WALKING_SURFACES, WAVE_MACHINE_SPOT,
} from '../data';
import { findArtworkLookedAt } from './find-artwork-looked-at';
import { findDaylight } from './find-daylight';
import { findFloorLook } from './find-floor-look';
import { findRoom } from './find-room';
import { findSurfaceHeight } from './find-surface-height';
import { isInSight } from './is-in-sight';
import { createPendulumRowModel, type PendulumRowModel } from './pendulum-row-model';
import { createTurntableModel, type TurntableModel } from './turntable-model';
import { createWaveMachineModel, type WaveMachineModel } from './wave-machine-model';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What the visitor is doing. They walk round the museum, and use the
 * artworks as they pass. For a closer look, they step up to an artwork, view
 * it, and step back to walk again. Stepping up and stepping
 * back each take a moment (`STEP_MS`).
 */
export type VisitorMode = 'walking' | 'stepping-up' | 'viewing' | 'stepping-back';

/**
 * The museum, and the visitor walking round it. It has three floors, joined
 * by stairs. The visitor is a circle on the floor, seen from above, at the
 * height of the floor or the stair that they stand on. Walls, balustrades
 * and furniture keep them out, but only those at the visitor's own height,
 * so they can walk under the balcony and over the doorways beneath it.
 *
 * The artworks run only where the visitor could see them move, the nearest
 * first, for as much time as the museum has for them each frame. The rest
 * stand still. The museum chooses which ones run, and whoever started them
 * advances them.
 *
 * Each visit has a ticket, whose number every artwork grows from.
 */
export interface MuseumModel extends Visit {
    readonly mode: VisitorMode;
    /** How far the visitor looks up, in radians, or down for less than 0. */
    readonly visitorPitch: number;
    /** Whether the visitor has walked since they came in. */
    readonly hasVisitorWalked: boolean;
    /** How many footsteps the visitor has taken. They take one for each stride that they move, so walking into a wall isn't one. */
    readonly footstepCount: number;
    /** What the floor is made of where the last footstep landed. */
    readonly footstepFloor: FloorLook;
    /** The room the visitor is in. */
    readonly room: RoomId;
    /** How many times the visitor has gone straight to a place, as the map takes them. */
    readonly journeyCount: number;
    /** How much daylight there is where the visitor is, from 0 in a dark gallery to 1 in most of the museum. */
    readonly daylight: number;
    /** Whether any of `rooms` can be seen from the room the visitor is in. */
    readonly isAnyRoomVisible: (rooms: readonly RoomId[]) => boolean;
    /** Whether a room is only glimpsed from the visitor's own, from far away. */
    readonly isFarRoom: (id: RoomId) => boolean;
    /**
     * Whether the visitor can use the artwork at `index` in the museum's
     * list, and its controls. They can as they walk, if it's close and they're
     * in front of it, and while they view it.
     */
    readonly isUsable: (index: number) => boolean;
    /** Whether the visitor walks in front of `spot`, looks toward it, and is within `reach` metres of it, or within their own reach without one. */
    readonly isInReach: (spot: FloorSpot, reach?: number) => boolean;
    /** The artwork that the visitor could step up to now: the one they look at, if it's close, while they walk. */
    readonly artworkInReach: HungArtwork | undefined;
    /** The artwork that the visitor steps up to, views and steps back from. */
    readonly artworkInView: HungArtwork | undefined;
    /** How far the visitor has leant in to the artwork in view, from 0 to 1. */
    readonly lean: number;
    /** Whether the artwork at `index` in the museum's list runs, rather than standing still. */
    readonly isRunning: (index: number) => boolean;
    /** The shortest time between one picture of the artwork at `index` and the next, in milliseconds. It's 0 for one that's close, which is drawn every frame. */
    readonly minFrameMs: (index: number) => number;
    /**
     * Whether the artwork at `index` in the museum's list can be heard. Only
     * one can at a time: the one in view, or the last one that the visitor
     * looked at from close by, for as long as they stay in front of it.
     */
    readonly isHeard: (index: number) => boolean;
    /** The turntable that the block with two shadows is on. */
    readonly turntable: TurntableModel;
    /** Whether the visitor can turn the turntable by hand: as they walk, if it's close and in front of them. */
    readonly isTurntableInReach: boolean;
    /** The row of pendulums on the way to the Sound gallery. */
    readonly pendulumRow: PendulumRowModel;
    /** Whether the visitor can start the pendulums again: as they walk, if they're close and in front of them. */
    readonly isPendulumRowInReach: boolean;
    /** The row of rods on the way to the Machines gallery. */
    readonly waveMachine: WaveMachineModel;
    /** Whether the visitor can tip the rods: as they walk, if they're close and in front of them. */
    readonly isWaveMachineInReach: boolean;
    /** How wide the visitor's view is for its height. It decides which artworks are in sight, and so which run. */
    viewAspect: number;
    walking: Walking;
    /** Stepping sideways, without turning. */
    strafing: Strafing;
    /** Whether the visitor sprints as they move, rather than walks. */
    isSprinting: boolean;
    /** Turns the visitor on the spot, by `radians`, to the right for more than 0, while they walk. */
    readonly turnBy: (radians: number) => void;
    /** Tilts the visitor's view up by `radians`, or down for less than 0, while they walk. */
    readonly tiltBy: (radians: number) => void;
    /** Steps up to the artwork in reach, if there is one. */
    readonly stepUp: () => void;
    /** Steps back from the artwork in view, if there is one. */
    readonly stepBack: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MuseumModelOptions {
    /** Chooses the tickets' numbers. Defaults to a source that always chooses the same ones. */
    readonly random?: Random;
    /** The ticket that the visitor came with, if they did. */
    readonly ticket?: number;
    /** Where the visitor starts. Defaults to just inside the entrance, facing the staircase. */
    readonly start?: VisitorPlace;
    /** How hard the artworks can work the device. Defaults to `ARTWORK_PACE`. */
    readonly artworkPace?: ArtworkPace;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the museum, with the visitor standing still. */
export function createMuseumModel(options: MuseumModelOptions = {}): MuseumModel {
    const { random = createRandom({ seed: 1 }), ticket: startTicket, start = START, artworkPace = ARTWORK_PACE } = options;
    const visitor = createWalkerModel({
        radius: VISITOR_RADIUS,
        walkSpeed: WALK_SPEED,
        sprintSpeed: SPRINT_SPEED,
        // Only the walker's `distanceToUse` reads this, and the museum works out what's in reach its own way
        facingCosine: 0,
        startPitch: 0,
        maxPitch: MAX_PITCH,
        x: start.x,
        z: start.z,
        heading: start.heading,
    });
    let visitorFloor = start.floor;
    let hasVisitorWalked = false;
    let journeyCount = 0;
    let footstepCount = 0;
    let footstepFloor = findFloorLook(FLOORS, visitor.x, visitor.z, visitorFloor) ?? 'stone';
    /** How much of a stride the visitor has moved since their last footstep, from 0 to 1. */
    let stride = STANDING_STRIDE;
    let ticket = startTicket ?? pickTicket(0);
    let hasTicket = startTicket !== undefined;
    let { room } = findRoom(ROOM_PLANS, visitor.x, visitor.z, visitorFloor) ?? ROOM_PLANS[0];
    let mode: VisitorMode = 'walking';
    let artworkInReach: HungArtwork | undefined;
    let artworkInView: HungArtwork | undefined;
    let artworkHeard: HungArtwork | undefined;
    /** How long the step up or back has lasted. */
    let stepMs = 0;
    /** Whether each artwork runs, by its index. */
    const running = HUNG_ARTWORKS.map(() => false);
    const minFrameMs = HUNG_ARTWORKS.map(() => 0);
    let viewAspect = 16 / 9;
    const turntable = createTurntableModel();
    const pendulumRow = createPendulumRowModel();
    const waveMachine = createWaveMachineModel();
    const gaze = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 };

    const model: MuseumModel = {
        get mode() {
            return mode;
        },
        get visitorX() {
            return visitor.x;
        },
        get visitorZ() {
            return visitor.z;
        },
        get visitorFloor() {
            return visitorFloor;
        },
        get visitorHeading() {
            return visitor.heading;
        },
        get visitorPitch() {
            return visitor.pitch;
        },
        get hasVisitorWalked() {
            return hasVisitorWalked;
        },
        get footstepCount() {
            return footstepCount;
        },
        get footstepFloor() {
            return footstepFloor;
        },
        get room() {
            return room.id;
        },
        get journeyCount() {
            return journeyCount;
        },
        get daylight() {
            return findDaylight(room, visitor.x, visitor.z);
        },
        get ticket() {
            return ticket;
        },
        get hasTicket() {
            return hasTicket;
        },
        isAnyRoomVisible(rooms) {
            for (let i = 0; i < rooms.length; i++) {
                if (room.visibleRooms.includes(rooms[i])) return true;
            }
            return false;
        },
        isFarRoom: (id) => room.farRooms?.includes(id) === true,
        get artworkInReach() {
            return artworkInReach;
        },
        get artworkInView() {
            return artworkInView;
        },
        get lean() {
            switch (mode) {
                case 'walking':
                    return 0;
                case 'stepping-up':
                    return stepMs / STEP_MS;
                case 'viewing':
                    return 1;
                case 'stepping-back':
                    return 1 - stepMs / STEP_MS;
            }
        },
        isRunning: (index) => running[index],
        minFrameMs: (index) => minFrameMs[index],
        get viewAspect() {
            return viewAspect;
        },
        set viewAspect(value) {
            viewAspect = value;
        },
        isUsable(index) {
            const hung = HUNG_ARTWORKS[index];
            return mode === 'walking' ? isClose(hung) : mode === 'viewing' && artworkInView === hung;
        },
        isHeard: (index) => artworkHeard?.index === index,
        turntable,
        isInReach: isSpotInReach,

        get isTurntableInReach() {
            return isSpotInReach(TWO_SHADOWS_SPOT);
        },
        pendulumRow,
        get isPendulumRowInReach() {
            return isSpotInReach(PENDULUM_ROW_SPOT);
        },
        waveMachine,
        get isWaveMachineInReach() {
            return isSpotInReach(WAVE_MACHINE_SPOT);
        },
        get walking() {
            return visitor.walking;
        },
        set walking(value) {
            visitor.walking = value;
        },
        get strafing() {
            return visitor.strafing;
        },
        set strafing(value) {
            visitor.strafing = value;
        },
        get isSprinting() {
            return visitor.isSprinting;
        },
        set isSprinting(value) {
            visitor.isSprinting = value;
        },

        turnBy(radians) {
            if (mode === 'walking') visitor.turnBy(radians);
        },

        tiltBy(radians) {
            if (mode === 'walking') visitor.tiltBy(radians);
        },

        buyTicket() {
            // The first is for the museum that they may have seen some of already
            if (hasTicket) ticket = pickTicket(ticket);
            hasTicket = true;
        },

        goTo(place) {
            visitor.placeAt(place.x, place.z, place.heading);
            visitorFloor = place.floor;
            room = findRoom(ROOM_PLANS, place.x, place.z, place.floor)?.room ?? room;
            mode = 'walking';
            artworkInView = undefined;
            stride = STANDING_STRIDE;
            journeyCount++;
        },

        stepUp() {
            if (mode !== 'walking' || artworkInReach === undefined) return;
            mode = 'stepping-up';
            stepMs = 0;
            stride = STANDING_STRIDE;
            artworkInView = artworkInReach;
            artworkInReach = undefined;
        },

        stepBack() {
            if (mode !== 'stepping-up' && mode !== 'viewing') return;
            // Stepping back part way up takes as long as the part stepped
            stepMs = mode === 'stepping-up' ? STEP_MS - stepMs : 0;
            mode = 'stepping-back';
        },

        update(deltaMs) {
            if (mode === 'stepping-up' || mode === 'stepping-back') step(deltaMs);
            else if (mode === 'walking') walk(deltaMs);
            // The visitor may have turned since the last tick, even with no time passing
            followGaze();
            artworkInReach = mode === 'walking' ? findArtworkLookedAt(HUNG_ARTWORKS, gaze) : undefined;
            artworkHeard = findArtworkHeard();
            chooseRunningArtworks();
            turntable.update(deltaMs);
            pendulumRow.update(deltaMs);
            waveMachine.update(deltaMs);
        },
    };
    model.update(0);
    return model;

    /** Picks a ticket's number, other than `current`. */
    function pickTicket(current: number): number {
        const next = 1 + random.nextIndex(LAST_TICKET);
        return next === current ? (next % LAST_TICKET) + 1 : next;
    }

    function step(deltaMs: number): void {
        stepMs = Math.min(STEP_MS, stepMs + deltaMs);
        if (stepMs < STEP_MS) return;
        if (mode === 'stepping-up') {
            mode = 'viewing';
            return;
        }
        mode = 'walking';
        artworkInView = undefined;
    }

    function walk(deltaMs: number): void {
        if (deltaMs === 0) return;
        if (visitor.walking === 'none' && visitor.strafing === 'none') {
            stride = STANDING_STRIDE;
            return;
        }
        hasVisitorWalked = true;
        const distance = ((visitor.isSprinting ? SPRINT_SPEED : WALK_SPEED) * deltaMs) / 1000;
        const moves = Math.ceil(distance / LONGEST_MOVE);
        for (let i = 0; i < moves; i++) moveVisitor(deltaMs / moves);
    }

    /** Moves the visitor for `deltaMs`, and then out of whatever they've walked into. */
    function moveVisitor(deltaMs: number): void {
        const fromX = visitor.x;
        const fromZ = visitor.z;
        visitor.update(deltaMs);
        // What pushes them out of one obstacle can push them into another, so each is tried again until they're clear of them all
        let tries = 0;
        while (pushOutOfObstacles()) {
            tries++;
            if (tries < MAX_TRIES) continue;
            // They're wedged between two, such as a plant and a wall. They stay where they were, or one could push them through the other
            const { pitch } = visitor;
            visitor.placeAt(fromX, fromZ, visitor.heading);
            visitor.tiltBy(pitch - visitor.pitch);
            break;
        }
        visitorFloor = findSurfaceHeight(WALKING_SURFACES, visitor.x, visitor.z, visitorFloor);
        room = findRoom(ROOM_PLANS, visitor.x, visitor.z, visitorFloor)?.room ?? room;
        takeFootsteps(Math.hypot(visitor.x - fromX, visitor.z - fromZ));
    }

    /** Pushes the visitor out of everything they've walked into, and returns whether that moved them. */
    function pushOutOfObstacles(): boolean {
        const fromX = visitor.x;
        const fromZ = visitor.z;
        // Only what is between their shins and the top of their head is in their way
        const shins = visitorFloor + STEP_OVER_HEIGHT;
        const head = visitorFloor + HEAD_HEIGHT;
        for (let i = 0; i < STANDS.length; i++) {
            const stand = STANDS[i];
            if (Math.abs(stand.x - visitor.x) > stand.reach || Math.abs(stand.z - visitor.z) > stand.reach || stand.maxY <= shins || stand.minY >= head) continue;
            visitor.pushOutOf(stand, stand.length, stand.width);
        }
        return Math.abs(visitor.x - fromX) + Math.abs(visitor.z - fromZ) > SMALLEST_PUSH;
    }

    /** Adds `distance` to the visitor's stride, and counts a footstep as they finish one. */
    function takeFootsteps(distance: number): void {
        stride += distance / (visitor.isSprinting ? SPRINTING_STRIDE : WALKING_STRIDE);
        if (stride < 1) return;
        stride -= 1;
        footstepCount++;
        footstepFloor = findFloorLook(FLOORS, visitor.x, visitor.z, visitorFloor) ?? footstepFloor;
    }

    function followGaze(): void {
        gaze.x = visitor.x;
        gaze.y = visitorFloor + EYE_HEIGHT;
        gaze.z = visitor.z;
        gaze.heading = visitor.heading;
        gaze.pitch = visitor.pitch;
    }

    function findArtworkHeard(): HungArtwork | undefined {
        const looked = artworkInView ?? artworkInReach;
        if (looked !== undefined) return looked;
        return artworkHeard !== undefined && isClose(artworkHeard) ? artworkHeard : undefined;
    }

    /** Whether something that stands on the floor is close to the visitor and in front of them, as they walk. */
    function isSpotInReach({ x, z, floor }: FloorSpot, reach = REACH): boolean {
        const dx = x - visitor.x;
        const dz = z - visitor.z;
        return mode === 'walking' && visitorFloor === floor && Math.hypot(dx, dz) <= reach && isAhead(dx, dz);
    }

    /**
     * Chooses which artworks run. While the visitor views one, it's the only
     * one. While they walk, it's those in sight, nearest first, until the
     * next one would take more time than is left. The nearest always runs.
     * One that's drawn less often takes less time.
     */
    function chooseRunningArtworks(): void {
        for (let i = 0; i < running.length; i++) running[i] = false;
        if (artworkInView !== undefined) {
            running[artworkInView.index] = true;
            minFrameMs[artworkInView.index] = 0;
            return;
        }
        let msLeft = artworkPace.budgetMs;
        for (let count = 0; count < running.length; count++) {
            let nearest: HungArtwork | undefined;
            let nearestDistance = Infinity;
            for (let i = 0; i < HUNG_ARTWORKS.length; i++) {
                const { area } = HUNG_ARTWORKS[i];
                if (running[i] || !isFrontInSight(HUNG_ARTWORKS[i])) continue;
                const distance = Math.hypot(area.x - gaze.x, area.y - gaze.y, area.z - gaze.z);
                if (distance >= nearestDistance) continue;
                nearestDistance = distance;
                nearest = HUNG_ARTWORKS[i];
            }
            if (nearest === undefined) return;
            const frameMs = findMinFrameMs(nearestDistance);
            const costMs = nearest.artwork.costMs * Math.min(1, EVERY_FRAME_MS / Math.max(1, frameMs));
            if (count > 0 && costMs > msLeft) return;
            running[nearest.index] = true;
            minFrameMs[nearest.index] = frameMs;
            msLeft -= costMs;
        }
    }

    /** Whether the visitor stands in front of an artwork, with some part of it in reach. */
    function isClose({ area, room: artworkRoom }: HungArtwork): boolean {
        if (!room.visibleRooms.includes(artworkRoom) || Math.abs(area.y - EYE_HEIGHT - visitorFloor) > REACH) return false;
        const fromX = visitor.x - area.x;
        const fromZ = visitor.z - area.z;
        const out = fromX * area.normalX + fromZ * area.normalZ;
        const pastSide = Math.max(0, Math.abs(fromX * area.rightX + fromZ * area.rightZ) - area.width / 2);
        return out > 0 && Math.hypot(out, pastSide) <= REACH;
    }

    function findMinFrameMs(distance: number): number {
        const { farFrames } = artworkPace;
        for (let i = farFrames.length - 1; i >= 0; i--) {
            if (distance >= farFrames[i].from) return farFrames[i].minFrameMs;
        }
        return 0;
    }

    /** Whether the visitor could see any of the artwork's front, going by where they look, and the rooms that can be seen. */
    function isFrontInSight(hung: HungArtwork): boolean {
        const { area } = hung;
        if (!room.visibleRooms.includes(hung.room) || (visitor.x - area.x) * area.normalX + (visitor.z - area.z) * area.normalZ <= 0) return false;
        return isInSight(hung, gaze, viewAspect);
    }

    /** Whether a point this far from the visitor is ahead of them, within the widest that a view can be. */
    function isAhead(dx: number, dz: number): boolean {
        return Math.cos(visitor.heading) * dx + Math.sin(visitor.heading) * dz > VIEW_COSINE * Math.hypot(dx, dz);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the visitor can look up or down, in radians. */
const MAX_PITCH = 1.3;
/** How many times the visitor is pushed out of what they've walked into, before they count as wedged. */
const MAX_TRIES = 6;
/** The smallest push that counts, in metres. */
const SMALLEST_PUSH = 0.0005;
/** How much of a stride a visitor who stands still has behind them, so their first footstep comes soon after they set off. */
const STANDING_STRIDE = 0.6;
/** How long a frame lasts on most screens. */
const EVERY_FRAME_MS = 1000 / 60;
/** The cosine of the angle from the middle of the view to its side, in a very wide window. */
const VIEW_COSINE = Math.cos((65 * Math.PI) / 180);

/** An obstacle as the walker's `pushOutOf` reads it, facing along its own length. */
interface ObstacleStand extends Stand {
    readonly length: number;
    readonly width: number;
    readonly minY: number;
    readonly maxY: number;
    /** How close a visitor can be to its middle before they might touch it. */
    readonly reach: number;
}

const STANDS: readonly ObstacleStand[] = OBSTACLES.map(({ x, z, turn, halfLength, halfWidth, minY, maxY, reach }) => ({
    x, z, facing: turn, length: 2 * halfLength, width: 2 * halfWidth, minY, maxY, reach: reach + VISITOR_RADIUS,
}));
