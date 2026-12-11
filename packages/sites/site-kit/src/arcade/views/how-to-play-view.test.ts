// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { refreshView } from '@mvtjs/html';
import type { DeviceKind } from '@mvtjs/game-kit/device';
import type { ControlRow } from '../../entry-types';
import { ARCADE_CONTROL_TABLE, describeKey } from '@mvtjs/game-kit/input';
import { HowToPlayView } from './how-to-play-view';

describe('HowToPlayView', () => {
    it('shows an arcade control as its keys from the table, with one set of caps for each key', () => {
        const view = show([{ action: 'Jump', inputs: [{ control: 'up' }] }], 'desktop');
        expect(keyNames(view)).toEqual(ARCADE_CONTROL_TABLE.up.keys.map(describeKey));
    });

    it('shows two directions of the d-pad as their first keys, then their second keys', () => {
        const view = show([{ action: 'Turn', inputs: [{ control: 'left-right' }] }], 'desktop');
        const [left, right] = [ARCADE_CONTROL_TABLE.left.keys.map(describeKey), ARCADE_CONTROL_TABLE.right.keys.map(describeKey)];
        expect(keyNames(view)).toEqual([`${left[0]} and ${right[0]}`, `${left[1]} and ${right[1]}`]);
    });

    it('shows a control pressed with others as its first key', () => {
        const view = show([{ action: 'Kick', inputs: [[{ control: 'primary' }, { control: 'up' }]] }], 'desktop');
        expect(keyNames(view)).toEqual([describeKey(ARCADE_CONTROL_TABLE.primary.keys[0]), describeKey(ARCADE_CONTROL_TABLE.up.keys[0])]);
    });

    it('shows no keys for an arcade control on a touch screen with no keyboard', () => {
        const view = show([{ action: 'Shoot', inputs: [{ control: 'primary' }], touchInputs: [{ button: 'Fire' }] }], 'handheld');
        expect(keyNames(view)).toEqual([]);
        expect(view.querySelector('.how-button')?.textContent).toBe('Fire');
    });
});

/** Returns the view of `controls` on a device of `deviceKind`, refreshed once. */
function show(controls: readonly ControlRow[], deviceKind: DeviceKind): HTMLElement {
    const view = HowToPlayView({ howToPlay: () => ({ controls }), deviceKind });
    refreshView(view);
    return view;
}

/** Returns the names of the sets of key caps shown, in order. These are the names assistive technology reads. */
function keyNames(view: HTMLElement): (string | undefined)[] {
    return [...view.querySelectorAll('.how-keys')].map((keys) => keys.getAttribute('aria-label') ?? undefined);
}
