# The Museum of Living Pictures

A museum to walk round in your browser. The building is in 3D, drawn with
PixiJS 3D. Every picture on its walls is in 2D, drawn with Pixi, and it
moves. You can go up to one and change it.

Run it with `npm run dev`, and open `http://localhost:5173/molp/`. Its address online is
[yortus.com/molp](https://yortus.com/molp/).

## How it fits together

- **The building is data.** Each room is a plan in [src/data/](./src/data/):
  its walls, floors, lamps and doorways, and what hangs where. The model
  reads the plans to keep the visitor out of the walls. The views read them
  to draw the building. Neither names a room.
- **An artwork is a small model and a Pixi view**, in a folder of its own in
  [src/artworks/](./src/artworks/). It doesn't know that it's in a museum.
  The museum hangs it, draws its label and its controls, and decides when it
  runs.
- **A visit has a ticket**, a number from 1 to 9999. Every artwork is passed
  a source of random numbers that comes from the ticket and the artwork's
  own id. So `/molp/?ticket=1234` shows everyone the same museum, and a
  new artwork leaves the others as they were.
- **A link can open at an exhibit.** `/molp/?ticket=1234&exhibit=fern`
  starts the visitor in front of the artwork whose id is `fern`, and
  `&gallery=nature` starts them in that gallery. Visitors copy these links from
  the plate under each artwork's label and under each gallery's wall text, as
  they take a closer look, or from the menu. So the ids of artworks and galleries
  are part of their addresses: if you rename one, its old links open at the
  entrance. `findViewingPlace` chooses where the visitor stands, and a test
  checks that there's room in front of everything you hang.
- **A phone draws less.** It has far less power than a computer, and gets hot if
  it uses all of it. So the museum draws fewer pixels there, and runs fewer
  artworks at once. A drag there also turns the visitor further. Each of these
  settings has a name that starts with `HANDHELD`.

## Hang an artwork

1. Create `src/artworks/<id>/`, as the others are laid out. `<id>.ts` holds
   what the museum needs before the artwork loads: its title, its label's
   words ([how to write them](#write-a-label)), its size and its cost. It imports the rest only when it's needed,
   so listing an artwork doesn't load its code.
2. Write its model and its view, and a `start-<id>.ts` that returns the view,
   the controls and `update`. Use only the `random` you're passed, never
   `Math.random()`. Describe the controls as data: sliders, choices and
   buttons. The museum draws them, so every artwork's controls look and work
   alike.
3. Set `costMs` to about how long it takes to run each frame. The museum runs
   the nearest artworks first, until their costs add up to its budget
   (`budgetMs`, in `ARTWORK_PACE`). It runs only those that the visitor can
   see, and draws the far ones less often and with fewer pixels. If your
   picture is made of dots about a pixel wide, as the fern is, set
   `isAlwaysSharp`, or the dots grow as the visitor steps back. A picture that
   a shader draws costs hardly any of the CPU's time. Two helpers in `src/artworks/shared/` set one up for you:
   `createShaderPicture` for a picture whose every pixel has a formula, and
   `createLinesPicture` for thousands of lines or dots. For a simulation on a
   grid, such as an animal's coat, pass its cells to `createShaderPicture` as
   `grid`. The shader reads them with `readGrid`, which blends each cell into
   the next, so a coarse grid still draws a smooth picture. For cells with
   crisp edges, as in the Game of Life, read them with `texelFetch` instead.
   For a picture drawn in pixels, use `createPixelPicture`. It holds a number
   for each square and a list of up to 64 colours, as an old computer did, so
   changing one colour changes every square that uses it.
   [pixel-art.ts](./src/artworks/shared/pixel-art.ts) helps you draw the
   squares, with shades mixed from two colours and smooth random numbers.
   For sparks and other things that shine, pass `isSoft` to
   `createLinesPicture`, and each line fades out toward its edges. For wet
   paint, pass `isGlossy`. To paint with a brush, use `createStrokesPicture`,
   which draws thousands of strokes with the marks of the brush's hairs in
   them, on a `createCanvasPicture`.

   A picture that paints itself, rests and starts again can keep time with a
   `createCanvasCycle`. Start it partly painted, so that a visitor never
   walks up to a blank canvas. If a painting has thousands of strokes, choose
   them in batches as they're needed. Choosing them all as it starts would
   hold up a frame.

   `createShaderPicture` can also read `textures` that you make yourself, such
   as a map of heights. For flat triangles that your own code places, use
   `createTrianglesPicture`. A landscape's shader can start from
   `NOISE_SHADER`, which has layers of smooth random numbers, and
   `DAYLIGHT_SHADER`, which has a sky, a sun and the air between.

   For random numbers in a shader, start from `HASH_SHADER`. Its `hash` works
   them out from whole numbers, so every GPU draws the same picture. Leave out
   the formula you'll see in many shaders, `fract(sin(...) * 43758.5453)`. Each
   GPU rounds `sin` a little differently, and the formula turns that into a
   different number. A visual test that uses it can pass on one machine and fail
   on another.
4. Add it to a wall in its gallery's plan, such as `chaos-gallery-plan.ts`,
   with how far along the wall it hangs. A test checks that it hangs clear of
   its neighbours, and that a visitor can stand in front of it.
5. Give it a visual test at its own size, with a fixed seed and a short time.

## Hang an artwork that makes a sound

An artwork is passed `playSound`, which plays a sound on the museum's sound
effects chip. Write a small audio view that calls it when the model changes, and
put that view beside the picture in the container that `start-<id>.ts` returns.
[start-two-loops.ts](./src/artworks/two-loops/start-two-loops.ts) shows how.

- **Only the artwork that the visitor is at is heard.** The museum leaves out the
  sounds of all the others, so your audio view doesn't need to check.
- **It's a picture first.** This is a museum of pictures, so draw something about
  the sound that a visitor couldn't tell by listening alone. It should still make sense
  with the sound off. Show each sound as it plays, too, such as a ring that spreads from where a ball lands. In the
  Sound gallery, visitors whose sound is off see a button that turns it on. The
  rooms that offer it are in `SOUND_ROOMS`.
- **Measure how loud it is in use**, not one note at a time. A visitor should
  hear it at about -24 to -28 LUFS. The Sound gallery's own song is much quieter
  than the other rooms' songs, so that it doesn't compete.

## Write a label

A visitor reads a label standing up, with the work in front of them. Write it
as a curator would, not as this README is written:

- **Name the thing.** Use the name that an expert would, such as "Koch
  Snowflake" or "Wet-in-Wet". A plain description also works, such as "Cottage
  by a River". Leave slogans to the gift shop.
- **Tell them something true that they can't see.** Who first did this, when,
  where it turns up in the world, or how it's made. Look every name and date up
  before you write it down.
- **Join your sentences up.** A row of very short ones sounds like an advert.
  So does a neat twist at the end. When you've said the last useful thing, stop.
- **Vary the shape.** Read the labels on either side of yours. If they both
  open with a person and a date, open with the picture.
- **Say what a touch does**, if it does anything, in one plain sentence.

The names of the rooms and every title are set in Marcellus, whose letters are
drawn like ones cut in stone. Everything longer is in Hanken Grotesk, which is
easier to read when it's small. Take both from
[src/fonts/](./src/fonts/font-families.ts) rather than naming a font yourself.
Marcellus has one weight, so make a title stand out by its size, not in bold.
The font files are also listed in the repo's `vitest.config.ts`, so that visual
tests draw them.

Aim for 45 to 80 words. A test photographs a few labels, but none of them
measures yours, so look at it on the wall. A name on a control is a noun or a
short instruction, such as "Solar wind" or "Start again", and fits on one line.

## Show one model in several pictures

The five valleys in the Film gallery are one flight. Each screen draws it in
its own way, so they always show the same place at the same moment. To do
this, describe the model as a `SharedModelSource`: an id, and a function that
creates it. Each picture's `start` function then calls `shareModel` with it,
instead of creating a model.

The first picture to start creates the model, and the others receive the same
one. The museum updates it once a frame while any of them runs, and lets it go
with the last of them. So a picture whose only model is shared leaves `update`
out.

## Open a gallery

1. Write its corridor's plan and its own, as
   [chaos-corridor-plan.ts](./src/data/chaos-corridor-plan.ts) and
   [chaos-gallery-plan.ts](./src/data/chaos-gallery-plan.ts) are, and add
   both to [building.ts](./src/data/building.ts). The next section says how to
   give each one a shape of its own.
2. List the rooms that can be seen from each one, in `visibleRooms`. The
   museum shows only those, and loads only the artworks in them. PixiJS 3D
   shades 32 lights at most, and every artwork in a gallery has one. If a
   gallery can only be glimpsed from far away, list it in `farRooms` too, and
   the lights over its artworks stay off until the visitor is closer. The tests
   check both the lights and the lines of sight.
3. Give it a doorway in the plan of the room before it. For most galleries
   that's the atrium. On the lower floor, it's the Lower Hall, whose round
   wall is now full, so the next gallery there would lead off a corridor. If a
   doorway is easy to miss, add a sign that points to it, in the plan's
   `directions`.
4. List it in [galleries.ts](./src/data/galleries.ts), so both maps show it.
5. Choose its song, and its corridor's, in
   [room-songs.ts](./src/sounds/room-songs.ts).

## Shape a room

You plan a room in metres, as if every wall ran straight along an axis. A
`Frame` ([frame.ts](./src/data/frame.ts)) then turns those axes, or bends them
round a circle, and takes everything planned on them along. So a curved wall
is a straight one with a radius.

- `createPassage` builds a corridor from straight and curved lengths, one
  after another, with windows and skylights where you say. Where an end meets a
  curved wall, set `intoWallAtStart` or `intoWallAtEnd`, so that its walls and
  ceiling run on into the curve. A straight end leaves a slit on each side.
- `createWall`, `createSlab`, `createFloor` and `createDoorwayInWall` all
  take a frame.
- A dome or a vault goes in the plan's `curvedCeilings`, with holes in it for
  the daylight ([curved-ceiling.ts](./src/data/curved-ceiling.ts)).
- `hangInCurve` hangs pictures round the inside of a curved wall. A picture is
  flat, so it puts a flat panel behind each one. `writeInCurve` does the same
  for a wall text.
- An oval is four arcs, as [sound-gallery-plan.ts](./src/data/sound-gallery-plan.ts)
  shows, and an oval dome can go over it.
- A wall can go in and out, as the gear's teeth do in
  [machines-gallery-plan.ts](./src/data/machines-gallery-plan.ts). It plans one
  gap between two teeth, and turns that round the middle of the room six times.
- `createSteppedRoom` builds a room from a drawing of it in squares, as the
  Pixels gallery is, with a ceiling that can go up in steps too.

For a room whose floor isn't one rectangle, list several walking surfaces, and
let them overlap a little. The model stops the visitor at a curved wall by
cutting it into short straight boxes, and you never see those.

The slabs of floor that you see are separate from those surfaces. A doorway
needs a slab of its own where a round floor stops short of it. Where two slabs
overlap, put one a millimetre lower, or they flicker through each other. A test
checks every doorway for both.

To let a visitor walk on glass, use the look `pane`. It has footsteps of its
own, and you can see through it, so list the room below in `visibleRooms`. A
ray of sunlight goes through it as well. The museum counts the lights of both
rooms together, so keep the lamps below to a few.

The shade in the corners takes about a second to work out for the whole
building, and several on a phone. So the build works it out
([building-shades-plugin.ts](./scripts/building-shades-plugin.ts)), and the
page downloads it. The dev server doesn't, so the page works it out there as it
opens, and always matches the plans that you're changing.

## Mark a place to stand

Two works in the Illusions gallery and its corridor look right from only one
place: the stretched eye, and the impossible triangle. A flat sticker on the
floor marks each place, with footprints that point the way to look. To add
one, list the place in the room's `viewpoints`. Work it out from where the work hangs, as
[illusions-gallery-plan.ts](./src/data/illusions-gallery-plan.ts) does, so that the
sticker moves whenever the work does.

## Keep a visitor steady

Some of the works in the Illusions gallery move in ways that can make a visitor
feel dizzy. If yours could, start it gently, and give it a control that slows
it to a stop. The gallery's wall text tells visitors that they can.

## Give a room its sound

Every room has a quiet song that goes round while you're in it. As you walk
into a room with another song, the last one fades out, and the new one fades
in. Two rooms can share a song, and then it plays on as you walk between them.
The corridors with windows all share the sound of the garden.

1. Write the song in `src/sounds/<name>-song.ts`, for the Audio90. Aim for
   something that you could stand beside for ten minutes: slow, soft, and with
   gaps in it. Start whatever never stops, such as wind, in a pattern called
   `start`. Then set `loop: 1`, so the song goes back to the pattern after it,
   and the wind doesn't start again.
2. If a rule places the notes, such as "every third beat", write the rule
   rather than the rows, with `writePattern`.
3. Measure how loud it is, with
   `npm run audio:render -- packages/sites/museum/src/sounds/<name>-song.ts`.
   Set the song's `volume` so it comes to about -24 LUFS. That's quieter than
   a game's music, so the command says that it's too quiet. Listen to the WAV
   file that it writes, too.
4. Keep it gentle. The ear is sharpest between about 2000 and 6000 Hz, so a
   whistle up there sounds harsh even when it's quiet. Play birds lower than
   real ones sing, start each note over at least 5 ms, and put a low-pass
   filter on anything that rings.

A footstep sounds like the floor that it lands on. The model finds that in the
plans, from the look of the floor's block, so a new room has footsteps already.
If you add a new kind of floor, add it to `FloorLook`, and give it a sound in
[footstep-sounds.ts](./src/sounds/footstep-sounds.ts). A visitor hears nearly
three footsteps a second, so a walk across it should come to about -36 LUFS, well
under the room's song.

## Hang an artwork in the dark

The Night Room and the Film gallery have no lamps, and the Pixels gallery has
only two dim blue ones. The pictures light the walls, the seats and the floor,
so an artwork that hangs there needs a little more:

1. Return a `glow` from its `start-<id>.ts`: the colour of the light that the
   picture gives off, and how bright it is. Both are read every frame, so the
   room changes with the picture.
2. **Never let it flash more than three times in any one second.** A flashing
   light that fills a dark room can bring on a seizure. If its glow changes
   quickly, check it with `listCrowdedFlashes`, from
   [src/artworks/testing/](./src/artworks/testing/), as the lightning's test
   does. Try the worst case too, such as someone touching the picture as fast
   as they can.
3. Hang it with `isInTheDark: true`. Its label and its controls turn dark. With
   `hasMirrorFloor: true` as well, the floor reflects all of it, as it does in
   the Night Room.

A room says how dark it is in its plan. `isDark` keeps daylight out of it.
`fade` makes the daylight run out as the visitor walks, as it does in the
corridors to the dark galleries. The bend in its corridor hides the Night Room
from the atrium, and a short wall beside its doorway hides the Film gallery.
Otherwise, a visitor in the atrium could see in, and every artwork in the
gallery would run.

## Try the build

The dev server is much slower to open than a build is, so time a build, and try
it on a real phone. Add `?exhibit=` and an artwork's id to the address to open
in front of the one you're working on.

Artworks load after Pixi's renderer has started, and the renderer can draw
only what was registered before then.
[register-pixi-parts.ts](./src/start/register-pixi-parts.ts) registers every
kind of display object. The dev server never shows a missing one, so walk
round a build (`npm run build:museum`) if an artwork uses something new from
Pixi.

## Add a sculpture

One that only turns is a single geometry, placed in
[sculptures-view.tsx](./src/views/sculptures-view.tsx). One that changes shape
is a view of its own in
[src/views/moving-sculptures/](./src/views/moving-sculptures/):

- `createShapeCycle` holds each of its shapes for a while, and then moves
  gently on to the next.
- `createMovingGrid` is a surface whose points you move every frame, such as
  the twisting surface and the melting shape.
- For many copies of one part, such as spheres or bars, use a `BatchedMesh3D`,
  and write where each copy goes. To give each copy a colour of its own as
  well, see the fox in cubes.

Then give it a label, in the `sculptureLabels` of its room's plan. `placeLabel`
stands it beside the sculpture, on the side that you say, and the building adds
the stand. Put it where a visitor who comes along will meet it, and off to one
side, so that the card doesn't cover the sculpture. A sculpture's label is
shorter than a picture's: 40 to 60 words. A test checks that a visitor can
stand and read it.

Move the sculpture only while `isShown` returns true. Give it a visual test in a small
scene of its own (`createSculptureScene`), since a test of the whole museum
takes much longer.

### Let the visitor turn it

[listen-to-turning.ts](./src/views/listen-to-turning.ts) turns something in
the 3D scene by hand, with the mouse, the visitor's hand or a finger. How far
it has turned is state in the model, since the visitor changes it. The rabbit
and the duck work this way: see
[turntable-model.ts](./src/models/turntable-model.ts) and
[two-shadows-view.tsx](./src/views/two-shadows-view.tsx).

The rods of the wave machine tip up and down instead.
[listen-to-tipping.ts](./src/views/listen-to-tipping.ts) works out which rod
was pressed, and which end of it, so the visitor moves the one that they
touched.

### Cast a real shadow

Only spotlights and the sun can cast shadows, and `castShadow` turns them on.
The museum has one such lamp. If you add another:

- Light it from the first frame until the sun's shadow is drawn, as the scene
  does for this one. Each new shadow makes PixiJS 3D draw them all again. The
  sun's needs every room to be there, and later most are hidden.
- Light it only for the rooms that can see its shadow, and count it in the
  test that counts the lights.
- Keep it more than a metre from what casts the shadow. Whatever is closer
  than that is left out.
- Shine it on a painted wall. A shadow on a white wall is faint, because the
  room's other lamps light it too.

## Avoid a pause

The browser compiles a shader the first time something draws with it, and
the page stands still while it does. So give every 3D mesh the same parts,
even those it has no use for, such as texture coordinates. Then it shares a
shader that's already compiled.

An artwork's own shaders compile in the background as its gallery loads, and
its picture shows once they're ready
([shader-precompiler.ts](./src/artworks/shader-precompiler.ts)). It finds
them on the `Mesh`es in the artwork's view, so create those with the view,
not later.

The building's shaders compile in the background too, while the page says that
the museum is opening. `prepareShaders`, in [load.ts](./src/start/load.ts),
receives them from PixiJS 3D before it draws anything.

Labels, signs and pictures are made when the visitor could first see them, one
a frame ([build-pacer.ts](./src/views/build-pacer.ts)). If you add something
that takes a few milliseconds to make, and there are many like it, put each in a
`MadeWhenSeenView`.

If a sculpture needs a shader that nothing in the entrance uses, draw a speck
with its material in the first frame, as
[sculptures-view.tsx](./src/views/sculptures-view.tsx) does for the shell and
the fox. The shader then compiles while the page still says that the museum is
opening.

Start each shader's source with `#version 300 es`. Without that
line, Pixi writes it for WebGL 1, and links it twice.

## Real works, and their credits

The pictures in the corridors are real works by other people, from Wikimedia
Commons. Each is in [src/artworks/loans/](./src/artworks/loans/), with a
`loan` that says who made it, who took the photo and on what terms. Those
details are on its label, and the list under the map links to the licence and
to the photo's own page. Keep all of them, because the licences ask for it.
Two of the photos are under CC BY-SA 3.0, one is in the public domain (CC0),
and the rest are under CC BY-SA 4.0. The licences cover only the pictures, not
the museum's code.

| Work | By | Photo |
| --- | --- | --- |
| [Binakol Blanket](https://commons.wikimedia.org/wiki/File:Binakol,_Northern_Luzon,_Abra,_Tinguian,_20th_century,_III.JPG) | Tinguian weavers, Abra, Philippines | Hiart, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Hold on Tight](https://commons.wikimedia.org/wiki/File:Gianni_Sarcone,_2003,_Hold_on_Tight,_mixed_media,_76_x_76_cm,_Museum_of_Illusions,_Kuala_Lumpur.jpg) | Gianni Sarcone | Ruotailfoglio, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Hypnotic Vibes](https://commons.wikimedia.org/wiki/File:Gianni_Sarcone,_1997,_Hypnotic_Vibes,_mixed_media,_70_x_70_cm,_Museum_of_Illusions,_Ljubljana.jpg) | Gianni Sarcone | Ruotailfoglio, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Maya Temples](https://commons.wikimedia.org/wiki/File:Henrique_Matos_2007_Maya_Temples_01.jpg) | Henrique Matos | Henrique Matos, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Optical Motion VII: Journey into Space](https://commons.wikimedia.org/wiki/File:2016_Henrique_Matos_Optical_Motion_VII_02.jpg) | Henrique Matos | Henrique Matos, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [The Second Day](https://commons.wikimedia.org/wiki/File:1974_The_Second_Day.jpg) | Jacob Wexler | Iawexler, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Viagem ao Infinito](https://commons.wikimedia.org/wiki/File:Henrique_Matos_2006_Viagem_ao_infinito_01.jpg) | Henrique Matos | Henrique Matos, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Wheels](https://commons.wikimedia.org/wiki/File:1968_Wheels.jpg) | Jacob Wexler | Iawexler, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

To add one, check that its page on Commons says that the artist allowed it, and
not only the person who took the photo. A photo of a recent painting is often
there by mistake.
