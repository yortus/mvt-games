// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Where the visitor stands, and the way they face. */
export interface VisitorPlace {
    readonly x: number;
    readonly z: number;
    /** The height of the floor they stand on. */
    readonly floor: number;
    readonly heading: number;
}

/** Someone's visit to the museum: their ticket, and where they are. */
export interface Visit {
    readonly visitorX: number;
    readonly visitorZ: number;
    readonly visitorFloor: number;
    readonly visitorHeading: number;
    /** The number that this visit's artworks all grow from. The same ticket shows the same museum. */
    readonly ticket: number;
    /** Whether the visitor has been given the ticket, or came with it. Without one, they can still look round. */
    readonly hasTicket: boolean;
    /** Buys the ticket for the museum as it is, and after that, one for another museum each time. */
    readonly buyTicket: () => void;
    /** Moves the visitor straight to a place, wherever they are. */
    readonly goTo: (place: VisitorPlace) => void;
}
