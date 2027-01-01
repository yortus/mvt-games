// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { GALLERIES } from '../data';
import { createLinkCopier } from './link-copier';

const [CHAOS, MATHEMATICS] = GALLERIES;

it('says for a while that it has copied a link, only for the place that the link is to', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const copier = createLinkCopier({ linkTo: (place) => `https://example.com/${GALLERIES.indexOf(place as typeof CHAOS)}` });
    await copier.copy(MATHEMATICS);
    expect(writeText).toHaveBeenCalledWith('https://example.com/1');
    expect(copier.stateOf(MATHEMATICS)).toBe('copied');
    expect(copier.stateOf(CHAOS)).toBe('not-copied');
    copier.update(60_000);
    expect(copier.stateOf(MATHEMATICS)).toBe('not-copied');
});

it('puts the link in the address bar if the browser refuses to copy it', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('refused'));
    const copier = createLinkCopier({ linkTo: () => `${window.location.href}#a-place` });
    await copier.copy(CHAOS);
    expect(copier.stateOf(CHAOS)).toBe('in-address-bar');
    expect(window.location.hash).toBe('#a-place');
});
