# The Museum of Living Pictures

A museum to walk round in your browser. The building is in 3D, drawn with
PixiJS 3D. Every picture on its walls is in 2D, drawn with Pixi, and it
moves. You can go up to one and change it.

Run it with `npm run dev`, and open `http://localhost:5173/museum/`.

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
  own id. So `/museum/?ticket=1234` shows everyone the same museum, and a
  new artwork leaves the others as they were.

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
   (`ARTWORK_BUDGET_MS`). A picture that a shader draws costs hardly any of
   the CPU's time. Two helpers in `src/artworks/shared/` set one up for you:
   `createShaderPicture` for a picture whose every pixel has a formula, and
   `createLinesPicture` for thousands of lines or dots. For a simulation on a
   grid, such as an animal's coat, pass its cells to `createShaderPicture` as
   `grid`. The shader reads them with `readGrid`, which blends each cell into
   the next, so a coarse grid still draws a smooth picture. For cells with
   crisp edges, as in the Game of Life, read them with `texelFetch` instead.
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
4. Add it to a wall in its gallery's plan, such as `chaos-gallery-plan.ts`,
   with how far along the wall it hangs. A test checks that it hangs clear of
   its neighbours, and that a visitor can stand in front of it.
5. Give it a visual test at its own size, with a fixed seed and a short time.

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
   both to [building.ts](./src/data/building.ts). A corridor that turns a
   corner and a room with three walls of artworks each have a shared plan
   already ([corner-corridor-plan.ts](./src/data/corner-corridor-plan.ts) and
   [gallery-room-plan.ts](./src/data/gallery-room-plan.ts)), so you only say
   what's in them. They take the floor from their doorway. Upstairs, they
   have skylights in place of glowing panels. For a room of another shape,
   write out its walls, as
   [logic-gallery-plan.ts](./src/data/logic-gallery-plan.ts) does, and hang
   its artworks with `hangOnWall`. The shared room plan can also paint the
   walls green (`wallLook`) and hang the pictures in gilt frames
   (`hasGiltFrames`), as the Painting gallery does.
2. List the rooms that can be seen from each one, in `visibleRooms`. The
   museum shows only those, and loads only the artworks in them. PixiJS 3D
   shades 32 lights at most, and every artwork has one. The tests check both
   the lights and the lines of sight.
3. Give it a doorway in the plan of the room before it. For most galleries
   that's the atrium. The stairs down to the Seeing gallery start in the
   entrance hall, so its doorway is in
   [entrance-plan.ts](./src/data/entrance-plan.ts). If a doorway is easy to
   miss, add a sign that points to it, in the plan's `directions`.
4. List it in [galleries.ts](./src/data/galleries.ts), so both maps show it.
5. Choose its song, and its corridor's, in
   [room-songs.ts](./src/sounds/room-songs.ts).

## Mark a place to stand

Two works in the Seeing gallery and its corridor look right from only one
place: the stretched eye, and the impossible triangle. A flat sticker on the
floor marks each place, with footprints that point the way to look. To add
one, list the place in the room's `viewpoints`. Work it out from where the work hangs, as
[seeing-gallery-plan.ts](./src/data/seeing-gallery-plan.ts) does, so that the
sticker moves whenever the work does.

## Keep a visitor steady

Some of the works in the Seeing gallery move in ways that can make a visitor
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

A footstep sounds like the floor that it lands on. The model finds that in the
plans, from the look of the floor's block, so a new room has footsteps already.
If you add a new kind of floor, add it to `FloorLook`, and give it a sound in
[footstep-sounds.ts](./src/sounds/footstep-sounds.ts).

## Hang an artwork in the dark

The Night Room and the Film gallery have no lamps. Their pictures light the
walls, the seats and the floor, so an artwork that hangs there needs a little
more:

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
corridors to both dark galleries. A short wall beside each gallery's doorway
hides it from the atrium. Without that wall, a visitor in the atrium could see
in, and every artwork in the gallery would run.

## Try the build

Artworks load after Pixi's renderer has started, and the renderer can draw
only what was registered before then.
[register-pixi-parts.ts](./src/start/register-pixi-parts.ts) registers every
kind of display object. The dev server never shows a missing one, so walk
round a build (`npm run build:museum`) if an artwork uses something new from
Pixi.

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

If a sculpture needs a shader that nothing in the entrance uses, draw a speck
with its material in the first frame, as
[sculptures-view.tsx](./src/views/sculptures-view.tsx) does for the shell. The
shader then compiles while the page still says that the museum is opening.

Start each shader's source with `#version 300 es`. Without that
line, Pixi writes it for WebGL 1, and links it twice.
