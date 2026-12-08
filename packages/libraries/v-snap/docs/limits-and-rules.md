# Limits and Rules

v-snap gives you the same images on every machine. To do that, it gives
up a few details, which this page lists. The page also lists the rules
your tests should follow, so that their images don't change from one run
to the next. [How It Works](how-it-works.md) explains why each limit is
there.

- [What the Images Leave Out](#what-the-images-leave-out)
- [Rules for Tests](#rules-for-tests)

## What the Images Leave Out

- **Images of HTML views have no text.** You see the layout and styling,
  but not the words. For a game's menus and panels, that's usually what
  matters, and it means a change of wording doesn't fail a test. If some
  words do matter, check them with an assertion.
- **HTML text is laid out as if every character were 0.625 em wide.**
  That's the width of each character in v-snap's blank font. So text may
  wrap, or be cut off with an ellipsis, at a different point than in your
  real font. Boxes that size themselves to fit their text may come out a
  different size too. A layout that looks right in the image can still
  overflow in the real page, and the other way round.
- **HTML views are captured at rest.** v-snap jumps each animation to its
  end, or removes it if it repeats forever. So an image shows where an
  animation ends, not a moment in the middle of it.
- **Canvas text is drawn in v-snap's own fonts,** one sans-serif and one
  monospace, unless you
  [register your own](configuration.md#your-own-fonts). If a character
  isn't in any of the fonts, such as ★ or an emoji, v-snap draws a box
  with the character's code point inside. So changing one such character
  to another still changes the image. Text that your view measures, to
  wrap or fit it, is measured in the same fonts. So if your font isn't
  registered, a line that overflows in your font may fit in the image.
- **Your own fonts are laid out by v-snap, not by the browser.** Latin
  text, with its kerning, comes out close to the browser's. Ligatures,
  other OpenType features and scripts such as Arabic may differ. Bold
  isn't faked for a family with no bold face, as a browser would fake it,
  so register the bold file too.
- **Text that reaches a canvas without the canvas's own text calls
  (`fillText` and `strokeText`) is drawn by the system,** in the system's
  own fonts. One example is Pixi's `HTMLText`, which draws HTML through an
  SVG image. Its images can differ between machines, so leave it out of
  visual tests.
- **Rotated `<img>` elements look a little jagged.** v-snap draws them
  without smoothing, because arm64 processors round smoothed, rotated
  images differently from other processors.
- **Small differences pass.** A pixel passes if each of its colour
  channels differs by at most 2, on a scale of 0 to 255. A real change is
  almost never that small.
- **Edge pixels can change more, across shader compilers.** SwiftShader
  uses one of two shader compilers, and they draw the edges of 3D shapes
  a little differently. So when a reference was drawn with the other
  shader compiler, a pixel may also differ by up to its largest step to a
  neighbour. That lets a layout that moved by one pixel, or a stray
  pixel, pass on a machine with the other shader compiler. A machine with
  the reference's own shader compiler still catches it. So run the visual
  tests in CI with each shader compiler that your team
  writes references with. [Two Shader
  Compilers](how-it-works.md#two-shader-compilers) explains.
- **Drawing is done in software,** on the processor. So it can differ a
  little from what a real graphics card draws.

## Rules for Tests

- **Don't leave global state changed, or depend on real time.** Either
  can make images change from one run to the next. Every canvas test file
  runs in one shared page, and the tests of an HTML test file share their
  page too. So a change that one test leaves behind affects the tests
  after it. That includes a `vi.mock` or a `vi.stubGlobal` that you don't
  undo. v-snap resets the state that it knows the libraries keep for
  themselves. Before each Pixi test, it destroys the bitmap fonts that Pixi
  made for `BitmapText`, so each test's text is drawn from a font that
  holds only its own characters. A font that you install with
  `BitmapFont.install` is yours, so v-snap leaves it alone.
- **If pixel-art and smooth tests share a Pixi texture, make it in the
  pose.** Pixi fixes a texture's sampling, sharp or smoothed, when it
  makes the texture. v-snap sets the default sampling from the test's
  `pixelArt` option as each pose starts. Say a module makes a texture once
  and caches it. The texture keeps the sampling of whichever test made
  it, so a later test of the other kind draws it differently. Its image
  then depends on which test ran first. A texture that sets its own
  sampling, such as a spritesheet's, draws the same in every test.

  A unit test in a visual test file isn't a pose, so v-snap doesn't set
  the default for it. A texture that it makes is made with the sampling
  of the last canvas test that ran, which may be in another file. That
  matters most for a picture that you load with Pixi's `Assets.load`,
  because Pixi caches it for as long as the page lives. If a unit test
  loads the picture first, every canvas test after it draws the picture
  with that sampling. So when a unit test and a canvas test share a
  texture, set its sampling yourself as you load it, such as with
  `texture.source.scaleMode = 'linear'`.
- **Keep the faces of a 3D scene further apart than the depth buffer can
  resolve.** The depth buffer stores how far away each surface is, to a
  limited precision. Two faces closer together than that fight over which
  one shows (z-fighting). People see them flicker on every GPU as the
  camera moves. In a test, the two shader compilers settle each fight
  differently, so the image fails across them. The gap you need grows
  with the square of the distance from the camera, and shrinks as you
  move the camera's near plane further out. So a gap that works close up
  can fight far away.

  Two faces in the same plane are at exactly the same depth, such as the
  sides of two boxes of the same width. The order that they're drawn in
  then decides which one shows. A renderer can sort what it draws by ids
  that it counts up for as long as the page lives, and canvas tests share
  one page. So the image can depend on how many objects the earlier
  tests made. It then passes in one order of the tests, and fails in
  another.

  Move the faces apart, or let one clearly overlap the other.
- **In a shader, hash with integers, not `sin`.** A common way to make
  noise in a shader is `fract(sin(x) * 43758.5453)`. It multiplies the
  last bits of `sin` up into the result. But `sin`'s last bits differ
  between the two shader compilers, and between GPUs too. So the noise
  differs all over the image, and the image fails across shader
  compilers. WebGL2's shaders have `uint`, and integer arithmetic produces
  the same bits on every machine. So hash with integers, such as with
  PCG's hash, and turn the result into a float at the end.
- **Give each canvas font a family that v-snap can draw.** v-snap draws
  canvas text in the fonts that you register, or in one of its own, the
  sans-serif one or the monospace one. It picks one by looking through your
  CSS font list, such as `'Arial, sans-serif'`, for the first family that
  you registered or that it knows. It knows every generic family, and
  common system fonts such as Arial, Helvetica, Segoe UI, Roboto, Consolas
  and Menlo. `monospace` and `ui-monospace` use the monospace font, and
  every other generic family uses the sans-serif font. So
  `'"Press Start 2P", monospace'` works, but `'"Press Start 2P"'` on its
  own fails its test, unless you register Press Start 2P's font file. If
  you end each list with `sans-serif` or `monospace`, it always works.

A test that breaks one of the first three rules can pass in the usual
order of the tests, and fail in another. To find one, run the visual
tests in a random order, with `--sequence.shuffle`, as
[Running the Tests](running-tests.md#commands) shows.
