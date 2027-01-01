import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createSoapFilmModel, MAX_BUBBLES, MIN_BUBBLES } from './models';
import { SOAP_FILM } from './soap-film';
import { SoapFilmView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the soap film, with its bubbles where `random` puts them. */
export function startSoapFilm({ random }: ArtworkOptions): ArtworkSession {
    const model = createSoapFilmModel({ random, sheetWidth: SOAP_FILM.width / SOAP_FILM.height });
    return {
        view: SoapFilmView({ model, width: SOAP_FILM.width, height: SOAP_FILM.height }),
        controls: [
            {
                kind: 'slider', label: 'Bubbles', min: MIN_BUBBLES, max: MAX_BUBBLES,
                value: () => model.bubbleCount,
                onValueChanged: (value) => { model.bubbleCount = value; },
            },
            {
                kind: 'slider', label: 'Movement', min: 0, max: 1,
                value: () => model.stir,
                onValueChanged: (value) => { model.stir = value; },
            },
        ],
        update: model.update,
    };
}
