import { createAudio90Sound } from 'audio90';
import { STROKE_MS } from './models';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** A metal plate bowed on its edge. The note swells as the bow bites, and rings on for a moment after it leaves. */
export const BOWED_PLATE = createAudio90Sound({
    oscillator: { wave: 'saw', unison: 2, detune: 0.05, spread: 0.4 },
    filter: { mode: 'lowpass12', cutoffHz: 700, keyTrack: 0.35 },
    vibrato: { semitones: 0.07, hz: 5, delayMs: 500 },
    envelope: { attackMs: 280, decayMs: 0, sustain: 1, releaseMs: 1100 },
    lengthMs: STROKE_MS,
    maxVoices: 2,
    volume: 0.38,
    reverb: 0.45,
});
