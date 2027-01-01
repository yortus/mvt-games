/** @jsxImportSource @mvtjs/html */

import type { Artwork } from '../artworks';
import './closer-look-view.css';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CloserLookViewBindings {
    /** Whether there's an artwork that the visitor could take a closer look at now. */
    readonly isOffered: () => boolean;
    /** The artwork that the visitor is taking a closer look at, if any. */
    readonly artwork: () => Pick<Artwork, 'title' | 'description'> | undefined;
    /** The address that opens the museum in front of that artwork, or undefined for something that isn't an exhibit, such as the map. */
    readonly link: () => string | undefined;
    /**
     * Whether the screen is small. It then has a button to take the closer
     * look, since there's no key for it, and one that shows the label's words
     * in large letters, since those on the wall are too small.
     */
    readonly isSmallScreen: boolean;
    /** The visitor pressed the button to take a closer look. */
    readonly onSteppedUp: () => void;
    /** The visitor pressed the button to step back. */
    readonly onSteppedBack: () => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The buttons for taking a closer look at an artwork. While the visitor
 * does, there's one to step back, one that copies a link to the artwork, and
 * on a small screen, one that shows the label. A screen reader reads the label out as the visitor steps up.
 */
export function CloserLookView({ isOffered, artwork, link, isSmallScreen, onSteppedUp, onSteppedBack }: CloserLookViewBindings): Element {
    // Presentation state: whether the label is showing. It closes as the visitor steps back
    let isLabelOpen = false;
    // Presentation state: what has become of the link since the visitor stepped up
    let linkState: LinkState = 'not-copied';
    const title = (): string => artwork()?.title ?? '';
    const description = (): string => artwork()?.description ?? '';
    return (
        <div class="closer-look" onRefresh={resetWhileNoArtworkInView}>
            <div class="closer-look-buttons" visible={() => isSmallScreen && isOffered()}>
                <button type="button" onClick={onSteppedUp} text="Closer look" />
            </div>
            <div class="closer-look-buttons" visible={() => artwork() !== undefined}>
                <button type="button" visible={() => link() !== undefined} onClick={(e) => void copyLink(e)} text={() => LINK_TEXTS[linkState]} />
                <button type="button" visible={isSmallScreen} aria-expanded={() => isLabelOpen} onClick={() => { isLabelOpen = !isLabelOpen; }} text="Label" />
                <button type="button" title="Step back (Space)" onClick={onSteppedBack} text="Step back" />
            </div>
            <div class="closer-look-label" visible={() => isLabelOpen}>
                <h2 text={title} />
                <p text={description} />
            </div>
            <div class="closer-look-spoken" role="status">
                <p text={title} />
                <p text={description} />
            </div>
        </div>
    );

    /** Copies the link. A browser that doesn't allow it, as on a page without HTTPS, shows the link in its address bar instead, to copy by hand. */
    async function copyLink(e: MouseEvent): Promise<void> {
        // After a click, Space should step back, and not press the button again. A press with a key has no clicks to count
        if (e.detail > 0) (e.currentTarget as HTMLButtonElement).blur();
        const address = link();
        if (address === undefined) return;
        try {
            await navigator.clipboard.writeText(address);
            linkState = 'copied';
        }
        catch {
            window.history.replaceState(undefined, '', address);
            linkState = 'in-address-bar';
        }
    }

    function resetWhileNoArtworkInView(): void {
        if (artwork() !== undefined) return;
        isLabelOpen = false;
        linkState = 'not-copied';
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type LinkState = 'not-copied' | 'copied' | 'in-address-bar';

const LINK_TEXTS: Readonly<Record<LinkState, string>> = {
    'not-copied': 'Copy link',
    'copied': 'Link copied',
    'in-address-bar': 'The link is in the address bar',
};
