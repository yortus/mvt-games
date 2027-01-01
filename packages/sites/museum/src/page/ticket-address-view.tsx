/** @jsxImportSource @mvtjs/html */

import { createReaction } from '@mvtjs/utils';
import { createMuseumLink } from './museum-link';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TicketAddressViewBindings {
    /** The visitor's ticket, or undefined before they have one. */
    readonly ticket: () => number | undefined;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Shows the visitor's ticket in the browser's address bar, so that a
 * bookmark, or the page loaded again, returns to the same museum. A visitor
 * who came by a link to an exhibit keeps its address until they buy another
 * ticket, at the entrance. It draws nothing on the page itself.
 */
export function TicketAddressView({ ticket }: TicketAddressViewBindings): Element {
    const updateAddressWhenTicketChanges = createReaction({
        watch: ticket,
        react: (number) => {
            // Replaced, not added to, so the browser's Back button still leaves the museum
            if (number !== undefined) window.history.replaceState(undefined, '', createMuseumLink(window.location.href, number));
        },
    });
    return <div onRefresh={updateAddressWhenTicketChanges} />;
}
