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
 * does, there's one to step back, and on a small screen, one that shows the
 * label. A screen reader reads the label out as the visitor steps up.
 */
export function CloserLookView({ isOffered, artwork, isSmallScreen, onSteppedUp, onSteppedBack }: CloserLookViewBindings): Element {
    // Presentation state: whether the label is showing. It closes as the visitor steps back
    let isLabelOpen = false;
    const title = (): string => artwork()?.title ?? '';
    const description = (): string => artwork()?.description ?? '';
    return (
        <div class="closer-look" onRefresh={closeLabelWhenNoArtworkInView}>
            <div class="closer-look-buttons" visible={() => isSmallScreen && isOffered()}>
                <button type="button" onClick={onSteppedUp} text="Closer look" />
            </div>
            <div class="closer-look-buttons" visible={() => artwork() !== undefined}>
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

    function closeLabelWhenNoArtworkInView(): void {
        if (artwork() === undefined) isLabelOpen = false;
    }
}
