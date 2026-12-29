// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How finely one screen draws the valley. The other screens have no part in it. */
export interface DetailModel {
    level: DetailLevel;
}

export type DetailLevel = 'low' | 'medium' | 'high';

export const DETAIL_LEVELS: readonly DetailLevel[] = ['low', 'medium', 'high'];

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createDetailModel(level: DetailLevel = 'medium'): DetailModel {
    return { level };
}
