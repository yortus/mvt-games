import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createTimesTablesModel, MAX_DOTS, MAX_TABLE, MIN_DOTS, MIN_TABLE } from './models';
import { TIMES_TABLES } from './times-tables';
import { TimesTablesView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the times tables, from a table that `random` chooses. */
export function startTimesTables({ random }: ArtworkOptions): ArtworkSession {
    const model = createTimesTablesModel({ random });
    return {
        view: TimesTablesView({ model, width: TIMES_TABLES.width, height: TIMES_TABLES.height }),
        controls: [
            {
                kind: 'slider', label: 'Multiply by', min: MIN_TABLE, max: MAX_TABLE,
                value: () => model.table,
                onValueChanged: (value) => { model.table = value; },
            },
            {
                kind: 'slider', label: 'Dots', min: MIN_DOTS, max: MAX_DOTS,
                value: () => model.dotCount,
                onValueChanged: (value) => { model.dotCount = value; },
            },
        ],
        update: model.update,
    };
}
