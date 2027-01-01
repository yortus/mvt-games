import { isHandheldDevice } from '@mvtjs/game-kit/device';
import { type GamePage, startGamePage } from '@mvtjs/game-kit/game-page';
import { createGamePageModel } from '@mvtjs/game-kit/game-page/plain';
import { createRandom } from '@mvtjs/game-kit/random';
import { createMouseCapture } from '@mvtjs/site-kit/showcase';
import { ARTWORK_PACE, EXHIBITS, HANDHELD_ARTWORK_PACE, type HungArtwork, SOUND_ROOMS } from './data';
import { createLinkCopier, createMuseumModel, findViewingPlace, type LinkPlace } from './models';
import { CloserLookView, createFullScreen, createMuseumLink, findExhibitInLink, findGalleryInLink, findTicketInLink, MuseumMenuView, SoundOfferView, TicketAddressView, VolumePreviewAudioView } from './page';
import { load } from './start';

// A link to an exhibit opens the museum in front of it, and one to a gallery opens it just inside
const linkedExhibit = findExhibitInLink(window.location.href);
const model = createMuseumModel({
    // Each visit finds another museum, unless the visitor came with a ticket
    random: createRandom({ seed: Math.floor(Math.random() * 2 ** 32) }),
    ticket: findTicketInLink(window.location.href),
    start: linkedExhibit === undefined ? findGalleryInLink(window.location.href)?.arrival : findViewingPlace(linkedExhibit, window.innerWidth / window.innerHeight),
    artworkPace: isHandheldDevice() ? HANDHELD_ARTWORK_PACE : ARTWORK_PACE,
});
const linkCopier = createLinkCopier({ linkTo });
const loading = document.querySelector('#loading');
// The browser keeps the Escape that frees the mouse to itself, so the menu opens as the mouse is lost
const mouseCapture = createMouseCapture({ onLost: () => openMenu(true) });
let page: GamePage | undefined;
// Whether the mouse was captured as the menu opened, so closing it captures the mouse again
let wasMouseCaptured = false;
try {
    let onDrawn = (): void => {};
    const drawn = new Promise<void>((resolve) => {
        onDrawn = resolve;
    });
    page = startGamePage({ starter: await load({ model, linkCopier, mouseCapture, onDrawn }) });
    await page.ready;
    // A right-click steps back from a closer look, so it never opens the browser's own menu, and nor does a long press on a touch screen
    page.element.addEventListener('contextmenu', (e) => e.preventDefault());
    page.element.addEventListener('pointerdown', (e) => {
        if (e.button === 2 && model.mode === 'viewing') model.stepBack();
    });
    page.element.append(CloserLookView({
        isOffered: () => model.artworkInReach !== undefined,
        artwork: () => (model.mode === 'viewing' ? model.artworkInView?.artwork : undefined),
        hasLink: () => findExhibitInUse() !== undefined,
        linkState: () => {
            const exhibit = findExhibitInUse();
            return exhibit === undefined ? 'not-copied' : linkCopier.stateOf(exhibit);
        },
        isSmallScreen: isHandheldDevice(),
        onSteppedUp: model.stepUp,
        onLinkPressed: () => {
            const exhibit = findExhibitInUse();
            if (exhibit !== undefined) void linkCopier.copy(exhibit);
        },
        onSteppedBack: model.stepBack,
    }));
    page.element.append(TicketAddressView({ ticket: () => (model.hasTicket ? model.ticket : undefined) }));
    addMenu(page);
    await drawn;
    loading?.remove();
}
catch (error) {
    if (loading !== null) loading.textContent = 'Sorry, the museum could not be opened. It needs a browser with support for 3D graphics.';
    throw error;
}

/** Returns the address of this museum, which opens at a place in it, or at the entrance without one. */
function linkTo(place?: LinkPlace): string {
    return createMuseumLink(window.location.href, model.ticket, place);
}

/** Returns the exhibit that the visitor looks at from close by, if there is one. The map and the ticket machine aren't exhibits. */
function findExhibitInUse(): HungArtwork | undefined {
    const hung = model.artworkInView ?? model.artworkInReach;
    return hung !== undefined && EXHIBITS.includes(hung) ? hung : undefined;
}

/** Opens the menu, and frees the mouse to use it with. */
function openMenu(isMouseCaptured: boolean): void {
    if (page === undefined) return;
    page.isPaused = true;
    wasMouseCaptured = isMouseCaptured;
    mouseCapture.stop();
}

/** Closes the menu, and the visitor walks on. */
function closeMenu(page: GamePage): void {
    page.isPaused = false;
    if (wasMouseCaptured) mouseCapture.restart();
}

/** Adds the menu, and the performance panel that it shows and hides. The museum stands still while the menu is open. */
function addMenu(page: GamePage): void {
    let hasPerformancePanel = false;
    const fullScreen = createFullScreen();
    // Whether the sound is off, and both volumes, kept in the visitor's browser
    const settings = createGamePageModel({ page, id: 'mvt-museum' });
    page.element.append(MuseumMenuView({
        isOpen: () => page.isPaused,
        visit: model,
        exhibit: findExhibitInUse,
        linkTo,
        isPerformanceShown: () => page.isMeasured,
        onOpened: () => openMenu(mouseCapture.isCaptured),
        onClosed: () => closeMenu(page),
        onGalleryPressed: (gallery) => {
            model.goTo(gallery.arrival);
            closeMenu(page);
        },
        fullScreen,
        onPerformanceToggled: () => {
            page.isMeasured = !page.isMeasured;
            if (hasPerformancePanel) return;
            hasPerformancePanel = true;
            void addPerformancePanel(page);
        },
        isMuted: () => settings.isMuted,
        roomsVolume: () => settings.musicVolume,
        footstepsVolume: () => settings.sfxVolume,
        onSoundToggled: settings.toggleMute,
        onRoomsVolumeChanged: (volume) => {
            turnSoundOn();
            settings.musicVolume = volume;
        },
        onFootstepsVolumeChanged: (volume) => {
            turnSoundOn();
            settings.sfxVolume = volume;
        },
    }));
    page.element.append(SoundOfferView({
        isOffered: () => settings.isMuted && !page.isPaused && SOUND_ROOMS.includes(model.room),
        onAccepted: turnSoundOn,
    }));
    page.element.append(VolumePreviewAudioView({
        music: page.sound.pageMusic,
        sfx: page.sound.pageSfx,
        roomsVolume: () => settings.musicVolume,
        footstepsVolume: () => settings.sfxVolume,
    }));

    /** A visitor who moves a volume slider wants to hear something, and so does one who accepts the offer. */
    function turnSoundOn(): void {
        if (settings.isMuted) settings.toggleMute();
    }
}

async function addPerformancePanel(page: GamePage): Promise<void> {
    const { PerfmonFloatView } = await import('@mvtjs/game-kit/perfmon');
    page.element.append(PerfmonFloatView({
        isOpen: () => page.isMeasured,
        metrics: () => page.metrics,
        unmeasured: () => page.unmeasuredMetrics,
        infoNote: 'Drag the panel to move it. You can hide it from the menu.',
    }));
}
