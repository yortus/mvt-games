/** @jsxImportSource @mvtjs/html */

import type { Artwork } from '../artworks';
import type { LinkState } from '../models';
import './closer-look-view.css';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CloserLookViewBindings {
    /** Whether there's an artwork that the visitor could take a closer look at now. */
    readonly isOffered: () => boolean;
    /** The artwork that the visitor is taking a closer look at, if any. */
    readonly artwork: () => Pick<Artwork, 'title' | 'description'> | undefined;
    /** Whether that artwork has a link of its own. Something that isn't an exhibit, such as the map, doesn't. */
    readonly hasLink: () => boolean;
    /** What has become of the link. */
    readonly linkState: () => LinkState;
    /**
     * Whether the screen is small. It then has a button to take the closer
     * look, since there's no key for it, and one that shows the label's words
     * in large letters, since those on the wall are too small.
     */
    readonly isSmallScreen: boolean;
    /** The visitor pressed the button to take a closer look. */
    readonly onSteppedUp: () => void;
    /** The visitor pressed the button to copy the link. */
    readonly onLinkPressed: () => void;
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
export function CloserLookView({ isOffered, artwork, hasLink, linkState, isSmallScreen, onSteppedUp, onLinkPressed, onSteppedBack }: CloserLookViewBindings): Element {
    // Presentation state: whether the label is showing. It closes as the visitor steps back
    let isLabelOpen = false;
    const title = (): string => artwork()?.title ?? '';
    const description = (): string => artwork()?.description ?? '';
    return (
        <div class="closer-look" onRefresh={resetWhileNoArtworkInView}>
            <div class="closer-look-buttons" visible={() => isSmallScreen && isOffered()}>
                <button type="button" onClick={onSteppedUp} text="Closer look" />
            </div>
            <div class="closer-look-buttons" visible={() => artwork() !== undefined}>
                <button type="button" visible={hasLink} onClick={pressLink} text={() => LINK_TEXTS[linkState()]} />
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

    function pressLink(e: MouseEvent): void {
        // After a click, Space should step back, and not press the button again. A press with a key has no clicks to count
        if (e.detail > 0) (e.currentTarget as HTMLButtonElement).blur();
        onLinkPressed();
    }

    function resetWhileNoArtworkInView(): void {
        if (artwork() === undefined) isLabelOpen = false;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LINK_TEXTS: Readonly<Record<LinkState, string>> = {
    'not-copied': 'Copy link',
    'copied': 'Link copied',
    'in-address-bar': 'The link is in the address bar',
};
