# The Three Sites and Their Themes: Follow-Ons

| Field    | Value      |
| -------- | ---------- |
| Priority | low        |
| Created  | 2026-11-01 |
| Updated  | 2026-11-29 |

## Description

Proposal [084](../../archive/084-three-sites-and-themes.md) split the Arcade
into three sites, the arcade, the demos and the puzzles, sharing
`packages/sites/site-kit/`, and gave them three themes. The visitor sees
them as Neon, Paper and Night, and the code calls them `arcade`, `light` and
`dark`. What 084 left for later, and what building it found, is here. Each
item can be done on its own, or dropped.

### The themes

- **A way into an entry of Night's and Paper's own.** Both are quiet themes
  (`isQuiet` in `site-kit/src/arcade/views/themes.ts`), so they borrow the
  way in that a visitor who asks for less motion gets: the card wall fades
  rather than burns. A way of their own, such as the card's photo growing
  to fill the screen, would suit them better than a fade.
- **The page's sounds in every theme.** The page plays Neon's sounds
  whatever the theme. Softer ones might suit Night and Paper.
- ~~**The docs' nav following the theme.**~~ Decided the other way
  (2026-11-01): the sites' nav no longer follows the theme either. It looks
  the same on every site and in every theme, so the bar stays put going
  from one site to another.
- **Entries reading the theme.** Entries can't see the theme yet. Sudoku
  could draw in ink on paper in Paper, say. It would need the theme passed
  to the entry's starter, and a decision on whether entries should change
  with it at all.
- **The card wall's burn shows only in Neon.** Only Neon burns, since the
  others are quiet themes. Keep it that way, or give the others an effect
  of their own (see the first item). The page's title, the pixel marquee,
  is Neon's in every theme on purpose.
- **Pale empty rows in Paper's highscore tables.** An empty row's dashes
  are faint on Paper's background (`.hs-row.is-empty` is at 55% opacity).
  Check them against the contrast test's ratios, and add the pair to
  `themes.test.ts` if they need one.
- **A font of our own.** The themes use the system's fonts, so on Windows,
  where Segoe UI has no small capitals, the browser makes up the titles'
  small capitals. A self-hosted font with real small capitals (Source Sans 3
  or Fira Sans, under the SIL Open Font License) would look the same on
  every device, for about 20 to 40 KB a weight, loaded only by a page that
  uses it. The home page's budget counts JavaScript only, so it wouldn't
  fail the build, but the demos' and puzzles' first view would be a little
  slower. The user's decision.
- **The outlined titles on real phones.** Night's and Paper's card titles
  are outlines (`-webkit-text-stroke`, with the letter filled over its
  stroke by `paint-order: stroke fill`, which hides the overlapping pieces
  of phones' variable fonts). They were checked in a desktop browser at a
  phone's size, with Windows' fonts. Check them on an Android phone and an
  iPhone.

### The cards' photos

- **Fruit Machine's crop shows a clipped label.** Its `thumbnailCrop`
  starts part way across a label, so "...rn machine" shows at the top left
  of its card in every theme. Move the crop, or the label.
- **Sudoku Digger's square photo includes its buttons.** In Night and Paper
  a card's photo is square, and the Digger's play area is only 480 pixels
  tall, so the square takes its whole height, buttons and all. A
  `thumbnailCrop` above the buttons would leave them out.
- **The thumbnail script can photograph another checkout's site.**
  `generate-thumbnails` uses whatever dev server answers on port 5173. If
  that server belongs to another checkout, such as a worktree, it takes
  that checkout's pictures. The script could check that the server it finds
  serves its own checkout, and stop if not. Found while making Sudoku
  Digger (081).

### Decided against for now (084 section 13)

- **Renaming the page's types** (`ArcadeEntry` to `SiteEntry`, and so on).
  Later, or never.
- **A landing page at the site's root**, with the three sites as doors, in
  place of the redirect to the arcade. The redirect stays for now.

## Acceptance Criteria

- [ ] Each item is done, or dropped with the reason.
- [ ] Each change to a theme passes `themes.test.ts`, and any new text on a
      new background has its contrast pair there.
- [ ] The demos' and puzzles' link previews are retaken after any change to
      how their card walls look (`npm run generate-thumbnails -w @mvtjs/demos --
      demos`).

## Progress Log

- **2026-11-01.** Created from 084's section 15 as 084 was archived.
- **2026-11-07.** The docs' page updates share the one dev server's
  socket: VitePress takes the option as `hmr`, not `ws`, so the dev server
  now passes it that way (5e4e3be1).
- **2026-11-29.** A clean-up of the notes. Took out the dev server item,
  done on 2026-11-07, and the search box's magnifier: the search moved into
  the nav, whose icons are CSS masks filled with `currentColor`, and the nav
  looks the same in every theme anyway. Renamed the themes to the names the
  visitor sees, Neon, Paper and Night. Added the thumbnail script's check
  of its server, a loose end from 081.
