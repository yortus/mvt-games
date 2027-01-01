/** @jsxImportSource @mvtjs/html */

import type { Visit } from '../artworks';
import { type Gallery, type HungArtwork, MUSEUM_NAME } from '../data';
import type { FullScreen } from './full-screen';
import { MuseumMapView } from './museum-map-view';
import { VolumeSliderView } from './volume-slider-view';
import './museum-menu-view.css';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MuseumMenuViewBindings {
    readonly isOpen: () => boolean;
    /** Whose visit it is, which the map and the ticket show. */
    readonly visit: Omit<Visit, 'buyTicket' | 'goTo'>;
    /** The exhibit that the visitor is at, if any. */
    readonly exhibit: () => HungArtwork | undefined;
    /** Returns the address of this museum, with its ticket. It opens in front of an exhibit, if it's passed one. */
    readonly linkTo: (exhibit: HungArtwork | undefined) => string;
    /** Fills the screen with the page, and stops. */
    readonly fullScreen: FullScreen;
    /** Whether the panel of how fast the page runs is showing. */
    readonly isPerformanceShown: () => boolean;
    /** Whether every sound is off. */
    readonly isMuted: () => boolean;
    /** How loud the rooms' own sounds are, and how loud the exhibits and the visitor's footsteps are, from 0 to 1. */
    readonly roomsVolume: () => number;
    readonly footstepsVolume: () => number;
    /** The visitor opened the menu. */
    readonly onOpened: () => void;
    /** The visitor closed the menu, to walk on. */
    readonly onClosed: () => void;
    /** The visitor pressed a gallery on the map, to go straight there. */
    readonly onGalleryPressed: (gallery: Gallery) => void;
    readonly onPerformanceToggled: () => void;
    /** The visitor turned the sound off, or on again, with the menu's button or the M key. */
    readonly onSoundToggled: () => void;
    /** The visitor moved one of the volume sliders, to a new volume from 0 to 1. */
    readonly onRoomsVolumeChanged: (volume: number) => void;
    readonly onFootstepsVolumeChanged: (volume: number) => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The museum's menu, and the button in the corner that opens it. It says how
 * to get about, and has a link to share this museum with, the sound's
 * controls, a switch for the performance panel, and the map, on a page of its
 * own. Escape opens the menu and closes it, and a click outside it closes it
 * too. M turns the sound off, or on again, whether the menu is open or not.
 *
 * It's marked as a modal dialog, so the arrow keys belong to it while it
 * shows, and don't walk the visitor.
 */
export function MuseumMenuView({
    isOpen, visit, exhibit, linkTo, fullScreen, isPerformanceShown, isMuted, roomsVolume, footstepsVolume,
    onOpened, onClosed, onGalleryPressed, onPerformanceToggled, onSoundToggled, onRoomsVolumeChanged, onFootstepsVolumeChanged,
}: MuseumMenuViewBindings): Element {
    // Presentation state: which page of the menu shows. It opens at the first
    let isMapOpen = false;
    // Presentation state: whether the visitor has copied the link since the menu opened
    let isLinkCopied = false;
    // Presentation state: whether the link opens at the exhibit that the visitor is at, rather than at the entrance
    let isLinkToExhibit = false;
    // The page that showed at the last refresh, so its first button receives the focus as it opens
    let shownPage: 'none' | 'main' | 'map' = 'none';
    let walkOnButton: HTMLButtonElement | undefined;
    let backButton: HTMLButtonElement | undefined;
    let linkField: HTMLInputElement | undefined;
    window.addEventListener('keydown', onKeyDown);

    return (
        <div class="museum-page" onRefresh={resetMenuWhileClosed} onDestroyed={() => window.removeEventListener('keydown', onKeyDown)}>
            <div class="museum-page-buttons" visible={() => !isOpen()}>
                <button type="button" title="Menu (Escape)" onClick={onOpened} text="Menu" />
                <button
                    type="button"
                    class="museum-full-screen-button"
                    visible={fullScreen.isSupported}
                    title={fullScreenText}
                    aria-label={fullScreenText}
                    aria-pressed={() => fullScreen.isOn}
                    onClick={toggleFullScreen}
                />
            </div>
            <div class="museum-menu-backdrop" visible={isOpen} onClick={closeWhenBackdropClicked}>
                <div class="museum-menu" role="dialog" aria-modal="true" aria-label="Menu" visible={() => !isMapOpen}>
                    <h1 text={MUSEUM_NAME} />
                    <div class="museum-menu-buttons">
                        <button
                            type="button"
                            class="museum-menu-main"
                            ref={(e) => { walkOnButton = e; }}
                            onRefresh={() => focusWhenPageOpens('main', walkOnButton)}
                            onClick={onClosed}
                            text="Continue"
                        />
                        <button type="button" onClick={() => { isMapOpen = true; }} text="Map" />
                        <button type="button" visible={fullScreen.isSupported} onClick={fullScreen.toggle} text={fullScreenText} />
                        <button type="button" onClick={onPerformanceToggled} text={() => (isPerformanceShown() ? 'Hide performance' : 'Show performance')} />
                        <button type="button" onClick={onSoundToggled} text={() => (isMuted() ? 'Turn sound on (M)' : 'Turn sound off (M)')} />
                    </div>
                    <div class="museum-menu-volumes">
                        <VolumeSliderView label="Rooms" volume={roomsVolume} onChanged={onRoomsVolumeChanged} />
                        <VolumeSliderView label="Exhibits and footsteps" volume={footstepsVolume} onChanged={onFootstepsVolumeChanged} />
                    </div>
                    <p text="The museum has eleven galleries of moving pictures, all of them drawn by computer as you look. Most can be changed with the controls beside them. On the ground floor, Chaos is to the left of the staircase and Mathematics to the right. The Night Room, which is kept dark, is beyond the stairs on the left. Nature, Logic, Painting and Film are on the first floor. Illusions, Pixels, Sound and Machines are on the lower floor. One staircase down is to the right of the entrance, and another is beside the main staircase." />
                    <dl>
                        <dt text="Walk" />
                        <dd text="Arrow keys or WASD. On a touch screen, use the pad" />
                        <dt text="Look around" />
                        <dd text="Click, then move the mouse. Press Escape to get your pointer back. On a touch screen, drag" />
                        <dt text="Use an exhibit" />
                        <dd text="Stand close to it and hold Space, then click or drag with the mouse. You can also put the dot over it instead of holding Space. On a touch screen, tap or drag" />
                        <dt text="Closer look" />
                        <dd text="Tap Space. You can then work the controls with the arrow keys and Enter" />
                        <dt text="Step back" />
                        <dd text="Tap Space or Escape, right-click, or walk away" />
                    </dl>
                    <p text={() => `${visit.hasTicket ? 'Your ticket is' : 'This is museum'} number ${visit.ticket}. It decides how each work looks, so anyone who opens this link will see the same museum.`} />
                    <div class="museum-menu-link">
                        <input type="text" readOnly aria-label="A link to this museum" ref={(e) => { linkField = e; }} value={link} onFocus={() => linkField?.select()} />
                        <button type="button" onClick={() => void copyLink()} text={() => (isLinkCopied ? 'Copied' : 'Copy link')} />
                        <label visible={() => exhibit() !== undefined}>
                            <input type="checkbox" checked={() => isLinkToExhibit} onChange={toggleLinkToExhibit} />
                            <span text={() => `Start at ${exhibit()?.artwork.title ?? ''}`} />
                        </label>
                    </div>
                </div>
                <div class="museum-menu museum-menu-map" role="dialog" aria-modal="true" aria-label="Map" visible={() => isMapOpen}>
                    <div class="museum-menu-buttons">
                        <button
                            type="button"
                            class="museum-menu-main"
                            ref={(e) => { backButton = e; }}
                            onRefresh={() => focusWhenPageOpens('map', backButton)}
                            onClick={() => { isMapOpen = false; }}
                            text="Back"
                        />
                        <p text="Select a gallery to go to it. The arrow shows where you are." />
                    </div>
                    <MuseumMapView visit={visit} onGalleryPressed={onGalleryPressed} />
                </div>
            </div>
        </div>
    );

    function fullScreenText(): string {
        return fullScreen.isOn ? 'Leave full screen' : 'Full screen';
    }

    function toggleFullScreen(e: MouseEvent): void {
        // After a click, Space should take a closer look, and not press the button again
        if (e.detail > 0) (e.currentTarget as HTMLButtonElement).blur();
        fullScreen.toggle();
    }

    function link(): string {
        return linkTo(isLinkToExhibit ? exhibit() : undefined);
    }

    function toggleLinkToExhibit(): void {
        isLinkToExhibit = !isLinkToExhibit;
        // What was copied was the other link
        isLinkCopied = false;
    }

    /** Copies the link. A browser that doesn't allow it, as on a page without HTTPS, leaves the link selected instead, to copy by hand. */
    async function copyLink(): Promise<void> {
        try {
            await navigator.clipboard.writeText(link());
            isLinkCopied = true;
        }
        catch {
            linkField?.focus();
        }
    }

    function onKeyDown(e: KeyboardEvent): void {
        if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'm' || e.key === 'M') onSoundToggled();
        if (e.key !== 'Escape') return;
        e.preventDefault();
        if (isOpen()) onClosed();
        else onOpened();
    }

    /** Closes the menu for a click on the dark area round it, and leaves a click inside it to its own buttons. */
    function closeWhenBackdropClicked(e: MouseEvent): void {
        if (e.target === e.currentTarget) onClosed();
    }

    /**
     * Moves the focus to the first button of a page as it opens, so the
     * keyboard works in it at once. The button calls this as it's refreshed,
     * which is only once its page shows, since nothing hidden can be focused.
     */
    function focusWhenPageOpens(page: 'main' | 'map', button: HTMLButtonElement | undefined): void {
        if (page === shownPage) return;
        shownPage = page;
        // Without this, a small screen would scroll to somewhere past the button
        button?.focus({ preventScroll: true });
    }

    /** Makes the menu ready for the next time it opens. */
    function resetMenuWhileClosed(): void {
        if (isOpen()) return;
        shownPage = 'none';
        isMapOpen = false;
        isLinkCopied = false;
        isLinkToExhibit = false;
    }
}
