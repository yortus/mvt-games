// `pixi-stage.ts` is not exported. The host imports it the first time it needs Pixi.
export { createEntryHost, type EntryHost, type EntryHostOptions, type PlayTarget, type Rect } from './entry-host';
export {
    advanceHeadless, type AdvanceHeadlessOptions, createHeadlessControls, createHeadlessSound, findThumbnailAdvanceMs, FRAME_MS, type HeadlessSound,
    startPixiHeadless, type StartPixiHeadlessOptions, waitForLayout,
} from './headless';
export { createPageSound, type PageSound, type PageSoundOptions, type SoundSettings } from './page-sound';
export { fitPlayArea, type PlayArea, type PlayAreaOptions } from './play-area';
export { MAX_STEP_MS } from './max-step-ms';
