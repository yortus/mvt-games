import type { MusicChip, SfxChip } from '@mvtjs/game-kit/sound';
import { setRefresh } from '@mvtjs/html';
import { createReaction } from '@mvtjs/utils';
import { FOOTSTEPS_PREVIEW, ROOMS_PREVIEW } from '../sounds';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface VolumePreviewAudioViewBindings {
    /** The page's own chips, which play while the museum stands still. Each plays at the volume of what it previews. */
    readonly music: Pick<MusicChip<'audio80'>, 'play'>;
    readonly sfx: SfxChip<'audio80'>;
    /** The two volumes, from 0 to 1. */
    readonly roomsVolume: () => number;
    readonly footstepsVolume: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays a short sound for each step that one of the menu's volume sliders moves, as loud as the visitor has just made it. */
export function VolumePreviewAudioView({ music, sfx, roomsVolume, footstepsVolume }: VolumePreviewAudioViewBindings): HTMLElement {
    const view = document.createElement('div');
    const playRoomSoundWhenRoomsVolumeChanges = createReaction({
        watch: roomsVolume,
        react: () => { music.play(ROOMS_PREVIEW); },
    });
    const playFootstepSoundWhenFootstepsVolumeChanges = createReaction({
        watch: footstepsVolume,
        react: () => { sfx.play(FOOTSTEPS_PREVIEW); },
    });
    setRefresh(view, refresh);
    return view;

    function refresh(): void {
        playRoomSoundWhenRoomsVolumeChanges();
        playFootstepSoundWhenFootstepsVolumeChanges();
    }
}
