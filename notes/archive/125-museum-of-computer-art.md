# Proposal: the Museum of Computer Art

> The demos' Gallery is a pleasure to walk round. This proposal builds a
> whole museum on the same idea, as a site of its own. You come in past a
> ticket desk, cross a tall atrium full of daylight, and climb a grand
> staircase to a second floor. Themed galleries lead off both floors:
> chaos, mathematics, logic, nature, painting and film. Some of them are
> dark. The building is in 3D, drawn with PixiJS 3D. Every artwork on its
> walls is in 2D, drawn with Pixi, and most of them move. You can walk up
> to one, read its label, and change it with the controls beside it. The
> museum opens with one gallery, then grows a gallery at a time.

**Status:** finished, and live at [yortus.com/molp](https://yortus.com/molp/)
since 2027-01-01. All five stages are done, and it has grown since, to
eleven galleries: Chaos, Mathematics, Nature, Logic, the Night Room, Painting,
Film, Illusions, Pixels, Sound and Machines. The Lower Hall's wall is full now.
It's called the Museum of Living Pictures. [What the spike found](#13-what-the-spike-found) is at the
end, with what it changed.

**Written:** 2026-12-28, on `vnext` at `22b9355f`, from the code of the
demos' Gallery, the site kit's showcase parts, the game kit's game page and
PixiJS 3D 0.1.0's own guide. Sections 1 to 12 were written before the spike,
so the measurements are all in section 13.

**Related:**
[the demos' Gallery](../../packages/sites/demos/src/showcase/),
[Building a Showcase](../../packages/sites/site-kit/src/showcase/README.md),
[a standalone game's page](../../packages/games/game-kit/README.md#a-standalone-game),
[`@mvtjs/pixi-3d`](../../packages/libraries/pixi-3d/README.md),
[the originality rules](../../packages/sites/arcade/src/entries/README.md#originality),
[106](106-showcases-as-a-site-mode.md) and
[108](108-showcases-out-of-the-entries.md) (how the showcases
came about).

**Terms.** A **gallery**, in lower case, is one themed room of the museum.
The demos site's own showcase is always "the demos' Gallery" here.

| # | Decision or recommendation | Section |
| --- | --- | --- |
| 1 | Make it a site of its own, `packages/sites/museum/` (`@mvtjs/museum`), served at `/museum/` | 3 |
| 2 | Call it the Museum of Living Pictures. A Museum of Computer Art already exists | 3.3 |
| 3 | Two floors round an atrium, seven galleries, and corridors with sculptures | 4 |
| 4 | Every artwork is a small model and a Pixi view of its own, and describes its controls as data | 6 |
| 5 | You use an artwork where it hangs. The museum never launches it full screen | 6.3 |
| 6 | Show only the room you're in and the rooms next to it, and load each gallery as you approach it | 8 |
| 7 | An artwork out of view stands still and keeps its last picture | 8.2 |
| 8 | Start with a spike, then open with the entrance, the atrium and the Chaos gallery | 11 |

---

## 1. Why Build a Museum

The demos' Gallery was made as a way to browse the demos. It turned out to
be worth visiting for itself. The pale floor, white walls and skylights are
calm, and a moving picture on a wall gets a kind of attention that a card
on a web page doesn't.

As a showcase, though, it can't grow much further. It holds the site's 14
demos, whatever they happen to be. Some of them, such as Reordering Lists,
are there to teach a technique. A museum can choose its works, group them,
and vary them from room to room.

It would also take some of what the current entries show about MVT further:

- **Many small models side by side.** One ticker runs about sixty
  independent artworks, and most of them stand still at any moment.
- **One model with many views.** Fruit Machine already has four views of
  one model. The film gallery puts five side by side, each drawing the same
  valley in the style of its period (section 5.6).
- **A large 3D place.** It would be the biggest scene built on
  `@mvtjs/pixi-3d`, so it tests the package before we publish it
  ([111](../tasks/backlog/111-publish-pixi-3d.md)).

## 2. What We Already Have

| Part | Where it is | What the museum needs beyond it |
| --- | --- | --- |
| A visitor who walks, turns and looks up and down | `createWalkerModel` | Height. The walker has only `x` and `z` today, so it can't climb stairs |
| The visitor's camera, and the glide up to a picture | `WalkerCameraView`, `frameScreen` | An eye height that changes. Today it's a fixed number |
| Looking round by dragging | `LookDragView` | It works as it is |
| A 2D view shown on a plane in 3D, with working buttons | `ScreenView` | A way to stand still (section 8.2) |
| The building's look | `RoomView`, `PaintingView`, `BenchesView` and `PotsView`, in the demos | The same materials and proportions, rebuilt to work for any room |
| A dark room | `LanternRoomView` | The same approach, with artworks on the walls |
| A page that runs one thing | `startGamePage` | It works as it is, with a menu of our own |
| Some of the art | Coral, Fractal Forest, Boids, Double Pendulum, Fireworks, Falling Sand | Pixi demos, so each can be reworked as an artwork |
| The mathematics for more | Fractalscope's eight fractals, Penrose Tiling's multigrid | Both demos draw on 2D canvases, so they need new views in Pixi |

`createLiveEntriesHost` is the one showcase part that the museum wouldn't
use. It runs a site's entries, and launches one through the page. The
museum's artworks are smaller than entries, and stay on the wall.

## 3. Where It Lives

### 3.1 A site of its own

| Option | For | Against |
| --- | --- | --- |
| **A site, `packages/sites/museum/`** | `packages/sites/` is for what gets deployed. A package there is a workspace without any setup, and the site shares an origin with the others | It has to be added to the dev server, the build and the checks by hand |
| A game, `packages/games/museum/` | The tools find a standalone game by themselves | That folder is mostly for proprietary games. Git ignores it, and a game there isn't a workspace. A museum isn't a game either |
| A fourth card wall site, on `startSitePage` | Each artwork would have its own address, search and link preview | Sixty entries, each with a thumbnail, a share picture and long text, is a lot to keep up. The card wall would also become the way in, and the building an extra |
| A bigger showcase for the demos | It needs the least new code | It would still be a way to browse the demos |

I recommend the first. The playground is the precedent, since it's a site
that doesn't use the site kit's page.

The museum's page calls `startGamePage`, as a standalone game's does. That
runs a Pixi starter in the entry host, with the arcade controls, gamepads,
touch controls, sound and the loop already in place. The parts for walking
round come from `@mvtjs/site-kit/showcase`. The museum fills the window,
and has a small HTML menu for the map, the settings and the way out.

### 3.2 What to change to add it

Several files list the sites by name, so each needs the museum too:

- `run-dev-server.ts`, the root `tsconfig.json`, `vitest.config.ts`, and
  the globs in `eslint.config.ts`
- the root build scripts and `deploy.yml`
- the checks `one-copy-of-utils.ts` and `link-previews.ts`
- the nav, in `site-nav.ts`, and its copies in the docs and the playground
- `AGENTS.md` and the Project Structure page

The nav gets its link when the museum opens, not before.

### 3.3 The name

The package is `@mvtjs/museum`, in `packages/sites/museum/`, at `/museum/`.
It's short, and it stays right whatever the title turns out to be.

The full title is a problem. A
[Museum of Computer Art](https://moca.virtual.museum/about.htm) (MOCA)
already exists. It's a nonprofit museum of digital art, online since 1993,
and it shows fractals among other things. Ours would have the same name, in
the same medium, on the same subject. The originality rules say that a title
must be our own, so I recommend choosing another before the museum opens.

**It's the Museum of Living Pictures.** That was settled on 2027-01-01. A search found none of
these four names in use:

- The Museum of Moving Pictures by Numbers
- The Museum of Living Pictures
- The Museum of Calculated Art
- The Computed Art Museum

A late change is cheap. The title is in one place in the code,
`museum-name.ts`, and the entrance wall, the menu, the page's title and the
link preview all read it from there.

## 4. The Building

### 4.1 The plan

Seven galleries lead off a central atrium, three downstairs and four
upstairs. North is at the top.

```
 GROUND FLOOR                              UPPER FLOOR

            +-------------+                          +-------------+
            | Night Room  |                          |    Film     |
            |   (dark)    |                          |   (dark)    |
            +-----+ +-----+                          +-----+ +-----+
                  | |                                      | |
 +--------+  +----+ +----+  +--------+    +--------+  +----+ +----+  +--------+
 |        |  |  landing  |  |        |    |        |  |  balcony  |  |        |
 | Chaos  +--+   stair   +--+ Mathe- |    | Nature +--+   open    +--+Painting|
 |        +--+   atrium  +--+ matics |    |        +--+   below   +--+        |
 |        |  |           |  |        |    |        |  |           |  |        |
 +--------+  +----+ +----+  +--------+    +--------+  +----+ +----+  +--------+
                  | |                                      | |
            +-----+ +-----+                          +-----+ +-----+
            |  Entrance   |                          |    Logic    |
            |    desk     |                          |             |
            +-----+ +-----+                          +-------------+
                street
```

Each corridor turns a corner before it reaches its gallery, which the
sketch leaves out. A real museum does this so that a room comes as a
surprise. Here it also means that you never see a gallery from the atrium,
and that keeps the scene cheap to draw (section 8.1).

### 4.2 The entrance

You start on the doorstep, facing in. The museum's name is on the wall
behind the desk. Beside it hangs a map of both floors, with each gallery
named and coloured. The map is a Pixi view on a screen, as the artworks
are. It shows where you are, and you can tap a gallery to go there. The
same map opens from the menu, so you can use it from any room.

Paying is pretend. You put a coin on the desk, and a ticket slides out. I'd
like the ticket to do something too. **Its number is the museum's random
seed.** Each artwork grows from that seed. So your visit has its own trees,
its own coastline and its own brush strokes. Come back with the same ticket
and you see the same museum. A link such as `/molp/?ticket=4217` shows
your museum to a friend. It costs very little, because models here already
use a seeded random source.

### 4.3 The atrium and the grand staircase

The atrium is two storeys high, with a glass roof. One wide flight rises
north to a half landing, where it splits in two. The two flights double
back to a balcony that runs right round the atrium.

These sizes are a starting point:

| Part | Size |
| --- | --- |
| From one floor to the next | 5 m |
| Ceilings in the galleries | 3.6 m, as in the demos' Gallery |
| The atrium | 16 m by 20 m, and 10 m high |
| Each flight | 2.5 m up over 16 steps, and 5.1 m along |
| A gallery | 12 m by 14 m, with room for 8 to 10 artworks |

A sculpture stands on the half landing, where everyone passes it. The Night
Room's doorway is to the left of the stairs, low and dark, where you can see
it from the front door. It was beneath the landing at first, and too easy to
miss.

### 4.4 The corridors and their sculptures

The corridors keep the look of the demos' Gallery. They have pale oak
floors, white walls with a grey skirting, benches and plants. Upstairs, skylights light
them. Downstairs there's a floor above, so tall windows down one side do
the same job.

Each corridor holds one or two sculptures, chosen to lead in to its
gallery. The sculptures are the only artworks in 3D.

| Corridor to | Sculptures |
| --- | --- |
| Chaos | A strange attractor as a bronze tube, and a Menger sponge |
| Mathematics | A Möbius band, and a curved tower of straight rods. The glass Klein bottle stands on the landing |
| Logic | A pyramid of cells that grows by a rule, one layer at a time, and a knight's tour of a chessboard, as one bent rod that rises with each move |
| Nature | A seed head with its spirals of seeds, and a shell |
| Painting | A torus knot covered in brush strokes, and one brush stroke on its own, standing in the air |
| Film | A wireframe head, turning, lit from inside |
| Night Room | The corridor stays empty, and gets darker as you walk |

PixiJS 3D already has torus knots. Most of the others are surfaces that a
formula describes, with two numbers in and a point in space out. One helper
that turns such a formula into geometry makes the Klein bottle, the Möbius
band and the shell.

## 5. The Galleries

Each list is a menu to choose from, not a commitment. A gallery opens with
six or more works that are good, rather than ten that are nearly good.
Works marked with an asterisk start from code we already have.

### 5.1 Chaos

This is a room of fractals and strange attractors, each with its own
colours. Fractalscope shows one fractal at a time and lets you choose.
Here, each one has a frame of its own.

- The Mandelbrot set*, on an endless slow dive that starts again
- A Julia set* whose constant drifts, so the whole shape keeps changing.
  You can move the constant yourself
- The Burning Ship*, Newton's pinwheel*, the Phoenix* and the Batik fold*
- A snowflake curve that adds its detail one step at a time
- Fractal trees through the seasons*
- A fern, drawn by one dot that jumps about at random
- A hundred double pendulums*, released a hair's breadth apart

### 5.2 Mathematics

- Penrose tilings*, dissolving from one symmetry to another
- A tiling of the hyperbolic plane that you can slide about
- A curve that fills a square
- A drawing made by circles turning on circles
- A harmonograph, whose two swinging pens fade as they slow
- The primes, laid out in a spiral
- Soap-film cells that shift as their centres wander

### 5.3 Logic

- Conway's Game of Life, on a wall-sized grid that you can draw on
- One-line automata that weave their history into a long cloth
- An ant that follows two rules, and builds a road
- Rock, paper, scissors between neighbouring cells, which makes spirals
- A maze that grows, is solved, and is swept away
- Falling sand, in a frame that you can turn over
- Threads that sort themselves by colour, one swap at a time
- Marbles that count, rolling down through switches that each one flips
- A map that a computer colours with four colours, backing up when it's stuck

### 5.4 Nature

Your notes left this one open. I'd fill it with things that grow, flock and
flow:

- A flock at dusk*
- Seed heads, where one slider changes the angle between seeds
- Frost that creeps in from the edges of a window
- Rain on a pond, with ripples that cross. You can touch the water
- Leaf veins that grow towards the light
- Slime mould, finding the shortest way between crumbs
- Animal coats, from spots to stripes on one slider
- A river, with every bed that it has left behind
- Jellyfish, drifting toward your light

Coral was on this list too. It's left out, because it makes the same kind of
pattern as the animal coats, in much the same way.

### 5.5 Painting

Each work here uses a technique, and paints itself as you watch. When it's
finished, it pauses, then starts a new canvas.

- Long brush strokes that follow a hidden current
- A scene in dots of pure colour that mix in the eye
- Mountains in ink wash, paler with distance
- Watercolour that bleeds into wet paper
- Marbled paper, which you can comb
- Poured and dripped enamel
- Blocks and lines that keep looking for their balance
- A landscape in oils, from the big brush down to the small one

A label names the technique, never a painter it resembles. The originality
rules allow a technique or a genre, and don't allow following someone's
artwork closely.

### 5.6 Film (dark)

This room is the history of computer landscapes, laid out like a cinema.
Five wide screens fly over **the same valley, at the same moment, in the
styles of five periods**. It's one model with five views:

1. Green lines on black, as an early 1980s ship's display would show it
2. Solid, flat-coloured hills, with the hidden lines gone
3. Hills coloured by height and shaded by a sun, in the style of the 1990s
4. Haze, water and soft shadows, in the style of the 2000s
5. As close to real as we can get it, with clouds and changing light

A slider beside the last screen moves the sun for all five. Smaller works
round the walls can show other subjects: an ocean, a city at night, a
planet built from noise.

The flyovers are still 2D Pixi artworks. The first two can project their
own lines and polygons. The later ones need a shader that draws the
landscape a pixel at a time.

### 5.7 Night Room (dark)

The pictures are the only light in this room, and they glow on the floor.

- Fireworks over water*
- Fireflies that slowly fall into step
- The aurora
- Curves on an oscilloscope
- A galaxy that winds up its arms
- Lightning that feels its way down to a plain
- Particles that leave trails of bubbles in a magnet's field

## 6. An Artwork

### 6.1 What an artwork is

An artwork has a model, a view and a label. It doesn't know that it hangs
in a museum. Its folder looks like a very small entry, with `models/` and
`views/`, in `packages/sites/museum/src/artworks/<id>/`. The museum sees
only this:

```ts
interface Artwork {
    readonly id: string;
    readonly title: string;
    /** About 60 words, for the label beside the frame. */
    readonly description: string;
    /** The size of its view, in its own pixels, which is also its shape on the wall. */
    readonly width: number;
    readonly height: number;
    /** Imports the artwork's code, and returns how to start it. */
    readonly load: () => Promise<(options: ArtworkOptions) => ArtworkSession>;
}

interface ArtworkOptions {
    /** Seeded from the visitor's ticket and the artwork's id. */
    readonly random: Random;
}

interface ArtworkSession {
    readonly view: Container;
    /** What the visitor can change, in the order its panel shows them. */
    readonly controls: readonly ArtworkControl[];
    /** Advances the artwork's model. The scene ticks its view. */
    readonly update: (deltaMs: number) => void;
}
```

### 6.2 Its controls are data

An artwork lists its controls, and the museum draws them. So sixty artworks
share one panel, which looks and works the same everywhere:

```ts
type ArtworkControl =
    | {
        readonly kind: 'slider';
        readonly label: string;
        readonly min: number;
        readonly max: number;
        readonly value: () => number;
        readonly onValueChanged: (value: number) => void;
    }
    | {
        readonly kind: 'choice';
        readonly label: string;
        readonly options: readonly string[];
        readonly index: () => number;
        readonly onIndexChanged: (index: number) => void;
    }
    | { readonly kind: 'button'; readonly label: string; readonly onPressed: () => void };
```

These are ordinary query and relay bindings, bound to the artwork's model.
Three controls is plenty for one artwork, and some don't need any. An
artwork can also respond to a pointer on the picture itself, as the pond
does.

The panel is a Pixi view on a card beside the frame, under the label. A
stand below the frame would be too low to read from close by.

### 6.3 Coming close

There are three distances:

1. **Across the room**, you see the pictures move.
2. **Within a step or two**, you can read the label and use the artwork
   where you stand. The controls work, and so does the picture, if it can
   be dragged.
3. **A closer look**, with a tap of Space, is there for anyone who wants it. The camera
   glides in until the picture, its label and its panel fill the view. The
   up and down arrows choose a control, left and right change it, and Enter
   presses a button. Space, Escape, a right-click or the Step back button steps
   back, and so does walking away with W, A, S or D. A gamepad's A and B
   buttons step up and back, and its d-pad works the panel. A phone has a
   button for it, since the panel is small there.

The first click captures the mouse, and moving it then looks round. Further
clicks do nothing. While you hold Space, your hand comes out in the middle
of the view. The mouse moves the hand and the view stays still, so you can
press the controls and drag the pictures nearby. Let go of Space, and the
mouse looks round again. If you let go within a quarter of a second, and
didn't move or press the hand, it was a tap, and the closer look starts. A closer look frees the mouse, with the same hand
in place of the cursor. Stepping back captures the mouse again if it was
captured before.

The demos' Gallery launches the page's own copy of a demo at step 3. The
museum doesn't. The artwork on the wall is the one you were watching, and
it carries on without a break.

### 6.4 Labels that can be read

The demos' Gallery cuts its labels off after five lines, because they only
need to name a demo. Here the text matters more. Standing 1.7 m from a wall
with the same camera, 1 m covers about 550 pixels of a 1080p window. Text
needs to be about 3 cm tall there to show at 16 pixels. A card 60 cm wide
then holds about 40 characters to a line, and 60 words fit in roughly ten
lines.

A phone's screen is too small for that. So the label also opens as an HTML
panel, from a button that shows during a closer look. The map's menu lists
every artwork with its text as well. That covers screen readers, and anyone
who can't or doesn't want to walk round.

## 7. Two Floors for One Walker

The walker is a circle on a flat floor. The museum's model adds the third
dimension, and the walker itself changes as little as possible.

- **The building is a list of floors and flights.** A floor is a rectangle
  at a height. A flight is a rectangle with a height at each end, so you
  walk up it as a ramp. The steps are only drawn.
- **The visitor's height comes from where they stand.** Where two floors
  overlap, the visitor stands on the one closest to their current height.
  That's how the model tells the balcony from the hall beneath it.
- **Each wall belongs to a floor.** Only the walls at the visitor's height
  push them back. Balustrades are walls too, so you can't fall off the
  balcony.
- **The camera follows that height.** `WalkerCameraView`'s `eyeHeight`
  becomes a value or a function, as its `viewWidth` is already.

Rooms, doorways, walls and hanging spots are data in one file for each
room. Tests can then check the plan itself (section 9).

## 8. Keeping It Fast

The demos' Gallery is one room, and it keeps all of itself in the scene.
The museum can't do that, for three reasons:

- **Lights.** PixiJS 3D shades at most 32 lights in a view, and ignores the
  rest. The demos' Gallery already uses 14, one spotlight for each
  painting. Sixty artworks would need nearly twice what's allowed.
- **Walls don't hide anything.** PixiJS 3D skips what's outside the
  camera's view. It still draws a room that's behind a wall.
- **Pictures.** `ScreenView` draws its content again every frame, even when
  you're facing the other way.

### 8.1 Only the rooms you could see

The model knows which room you're in. It shows that room and the ones that
open straight on to it, and hides the rest, lights included. Because each
corridor turns a corner, that's always enough. From the atrium, you see the
corridors, and never a gallery.

A hidden light doesn't cost anything, so the limit of 32 applies to one
neighbourhood at a time. A test adds up the lights for every room and its
neighbours, so a new spotlight can't quietly put another one out.

Each gallery's code loads as you turn into its corridor. At the walking
speed of the demos' Gallery, a 10 m corridor is about 4.5 seconds' walk,
which is time to load it and draw its first pictures. If a gallery isn't
ready, its frames start out blank and fade in.

### 8.2 Pictures that stand still

An artwork runs while it's near and in front of you. Otherwise it stands
still. Its model and view aren't ticked, and its texture isn't drawn, so the
frame keeps its last picture. When you turn back, it carries on.

This needs one addition to `ScreenView`, a binding such as `isLive`. While
it's false, the screen leaves its content alone. The showcases could use it
too.

It has a second benefit. A gallery draws each artwork once as it loads, and
that's its still picture. So the museum doesn't need a thumbnail file for
each artwork.

The cost is memory. A picture of 1024 by 768 pixels takes about 3.1 MB on
the GPU. Three galleries of ten would hold about 94 MB, and all sixty
artworks about 190 MB. So a gallery is released once you're two rooms away.

How many artworks can run at once is a question for the spike. The demos'
Gallery runs two. A museum room should have more than that moving, or it
feels asleep.

### 8.3 Shaders for the heavy pictures

Fractalscope works out its fractals in JavaScript, a few rows at a time,
on a budget. That suits one fractal, and wouldn't suit six in a room. A
fragment shader works out every pixel on the GPU, every frame.

The three sites, the kits and the libraries don't have a 2D shader yet, so
this is new ground:

- A shader's numbers have about seven digits. A picture 1024 pixels wide
  can zoom in roughly ten thousand times before it turns to blocks. The
  endless dive has to turn round before then.
- Visual tests draw in software, where a heavy shader is slow. Each one
  needs a setting for fewer iterations.
- The repo runs on WebGL today, so GLSL is enough. WebGPU would need each
  shader written again in WGSL.

### 8.4 True colours

One thing needs care. The demos' Gallery uses the `'aces'` tone curve,
which stops the bright walls from burning out. The curve also shifts every
colour in the scene, the pictures included. It hardly matters there,
because a demo shows its true colours once it launches. The museum never
launches one, so the picture on the wall has to be right.

There are two ways to try. One is to turn the curve off, and keep the
lights low enough that white walls don't clip. The other is to undo the
curve in the picture's own material. The spike should settle it.

## 9. Testing

| What | How |
| --- | --- |
| The plan | A unit test walks the plan from the doorstep, and checks that you can reach a spot in front of every artwork, upstairs too |
| The lights | A unit test checks that each room and its neighbours use 32 lights or fewer |
| The stairs | Unit tests climb each flight, and walk both over and under the balcony |
| Each artwork | One visual test, at its own size, with a fixed seed and a short time. Its model has unit tests where its rules are worth checking |
| The building | One or two whole-screen visual tests, one bright and one dark, and a leak test as each room is released |

Sixty artworks add sixty reference images. That's the main cost to the test
run, so an artwork's picture should be small and quick to pose.

## 10. What the Museum Leaves Out

- **Other visitors.** You have the museum to yourself.
- **Works by other people.** Everything is made here, from scratch.
- **The demos.** Teaching demos stay in the demos site, whose Gallery stays
  as it is. An artwork that starts from a demo is its own version, made to
  hang on a wall.
- **three.js.** The building is PixiJS 3D, and the artworks are Pixi.

## 11. Stages

Each stage ends with something you can walk round and review.

0. **A spike, to decide whether to go on (done).** Build one bright room and one
   dark room, joined by a staircase, with grey boxes for most of the
   detail. Hang ten artworks, including two fractal shaders. It answers
   these questions:
   - How many artworks can run at once at 60 frames a second, on your
     machine and on a phone?
   - Does climbing the stairs feel good, and does the atrium look as grand
     as it should?
   - Which answer to the tone curve looks right (section 8.4)?
   - Is a label comfortable to read?
1. **The building (done).** The museum's package and page, floors and flights for
   the walker, the rooms you could see, and the entrance, atrium and one
   corridor. Its other doorways are closed off, with a sign.
2. **Artworks (done).** The `Artwork` type, frames, labels, the controls panel,
   stepping up, and standing still. Three artworks prove it.
3. **Chaos, then open (done).** The first full gallery, the desk and ticket, the
   map, the final title, a link preview and the nav's link. This is the
   first version for the public.
4. **A gallery at a time.** Mathematics first (done), since Penrose Tiling's
   mathematics is ready. Then Nature, Logic, the Night Room, Painting and Film
   (all done). Film came last because its later screens were the hardest
   work here. Each gallery brings its corridor's sculptures with it.
5. **Sound (done).** Footsteps that change with the floor, and a quiet sound for
   each room, on the Audio90.

## 12. Open Questions

1. **Is the title right?** Yes. It's "The Museum of Living Pictures"
   (section 3.3), decided on 2027-01-01 after comparing it with nine others.
2. **Should the ticket be the seed?** Stage 3 went ahead with yes.
3. **Should the museum have the sites' nav across the top?** Stage 3 went
   ahead without it. The museum fills the window, with its own small menu,
   and the other sites' navs link to it.
4. **Is Mathematics the right second gallery?** Yes, and Nature was the
   third, Logic the fourth, the Night Room the fifth and Painting the sixth.
   Film was the last.
5. **What happens to artworks on a slow phone?** The spike may find that
   only one or two can run at once. The others could stand still, or tick
   in turn at a lower rate.

## 13. What the Spike Found

The spike hung ten artworks: six of the demos as they are, two fractal
shaders, and two new pieces. The times are from one laptop (an RTX 4070
Laptop GPU) in Chrome at 1920 by 1080, as whole frames.

| Artworks running | CPU per frame | Frames a second |
| --- | --- | --- |
| 0 | 0.7 ms | 57 |
| 3 | 8.2 ms | 57 |
| 6 | 12.2 ms | 56 |
| 10 | 18.4 ms | 51 |

**How many can run at once depends on which ones they are.** Coral took 4.7 ms
of the CPU alone, and Fractal Forest 4.1 ms. The two shaders took 0.1 ms or
less. With the CPU slowed four times, two artworks ran at 56 frames a second,
and Coral as the third brought that down to 15. So the museum should give each
artwork a time budget, and not only count them. The heavy ones, such as Coral,
should become shaders. No real phone has been measured yet.

**The tone curve is undone for the art** (section 8.4). The building keeps the
`'aces'` curve, and the material of a picture or a card undoes it. A picture
then matched its own colours to within 1 part in 255. This has only a WebGL
version so far.

**A label needs a closer view on a phone.** At 1080p, its letters are about
17 pixels tall from 1.7 m. On a phone held sideways they're 6 to 8, even
stepped up. So the HTML panel in section 6.4 is needed, not only useful.

**The Perfmon's GPU figure reads too low here.** It takes the middle time of
the frame's separate drawing calls, and each running `ScreenView` is one.

### What changed in the building

- **The Film gallery's doorway is at the north end of the east balcony.** The
  tall window over the landing fills the middle of the north wall, where
  section 4.1 had put it. So the balcony runs round three sides, not four.
- **Corners are shaded once, as the building loads.** White walls in even
  light looked flat. Each vertex now holds how much of the room around it is
  open, so corners and the undersides of the balcony are darker. It costs
  nothing each frame.
- **The doorways, the corridor and the entrance all see each other**, so
  stage 1 has every room showing. The test of the sight lines matters from
  stage 3, when the first gallery is hidden from the atrium.
- **A click captures the mouse**, and moving it then looks round, as in a
  first-person game. Escape frees it and opens the menu, and closing the
  menu captures it again. A press that moves still drags, and touch works as
  it did. Holding Shift sprints.
- **The nav, the deploy and the link preview wait for stage 3**, when the
  museum opens. Until then `npm run dev` serves it, at
  `/museum/`. (It's now at `/molp/`.)

### What the artworks found

- **Three artworks hang in the corridor to the Chaos gallery**, on the walls
  that face the windows: a Julia set, a hundred double pendulums and a
  Barnsley fern. They can move into the gallery when it opens.
- **Stepping up isn't needed to use an artwork.** The first version made a
  click glide the camera in, and the controls worked only from there. It
  felt artificial, because you stopped being a visitor each time. Now the
  controls work from wherever you stand, and the closer look is an extra.
- **Holding Space brings out a hand.** We tried two other ways first. One was
  a dot in the middle of the view that worked the controls when you pressed.
  The other was a click that switched between looking round and a cursor.
  With a key to hold, a click only ever uses something, and there's no mode
  to forget.
- **All three are cheap.** On a laptop with an RTX 4070, Julia takes 0.02 ms
  of the CPU's time a frame, the pendulums 0.2 ms, and the fern up to 0.3 ms
  as it grows. The museum allows 6 ms between them.
- **The panel is small on a phone.** Each row is about 30 pixels tall on a
  screen 360 pixels high. A press anywhere in a row counts, but it still
  needs trying with a real finger.
- **The artworks all load as the museum opens.** Loading them a gallery at a
  time, and releasing them, waits for stage 3, when there are enough of them
  to matter.

### What opening the museum found

- **Nine artworks hang in the Chaos gallery.** The six new ones are a dive
  into the Mandelbrot set, the Burning Ship, Newton's pinwheel, a batik fold,
  a snowflake curve and a tree through the seasons. The Phoenix fractal is
  left out, since three walls of three were full.
- **The sculptures are for looking at.** The sponge and the attractor stand
  in the corridor, and the corridor's walls hold only a few words about the
  gallery, so the first artworks you meet are in the gallery itself.
- **The map and the ticket machine are artworks to the code.** They hang,
  load and take presses as an artwork does, and they're passed the visit,
  which they show and change. An artwork is passed it too, and has no need
  of it.
- **The first ticket is for the museum you're already in.** A visit has a
  number from the start. Buying a ticket shows it to you, and puts it in the
  page's address. The next coin buys another museum.
- **A gallery loads as you reach its corridor**, and is released once you're
  two rooms away. Its artworks start 200 ms apart. Each one's first picture
  takes a frame of 35 to 60 ms, as its shader compiles, so starting them
  together would be a pause you'd notice.
- **A mesh without texture coordinates needs a shader of its own.** The bronze
  attractor was the first of its kind to come into view, and compiling its
  shader stopped the museum for 0.2 s. Giving it coordinates that nothing
  reads fixed that.
- **The first build couldn't draw the gallery**, though the dev server could.
  Pixi's renderer reads which kinds of display object it can draw as it
  starts, and the build had put meshes in the artworks' own files, which load
  later. The museum now registers every kind before it starts. So a stage
  isn't finished until someone has walked round a build.
- **The gallery is quick on a laptop.** With all of it in view at 1920 by
  1080, a frame takes about 2 ms on an RTX 4070 Laptop GPU. Neither a phone nor
  a slower graphics chip has been measured.

### What the Mathematics gallery found

- **Nine artworks hang in it.** They're a curve that fills a square, two pens
  on pendulums, circles that turn on circles, star patterns, Penrose's tiles,
  a floor in hyperbolic space, a soap film, times tables round a circle, and
  the primes in a spiral. You can use five of the pictures themselves. For
  example, you can sketch a shape for the circles to learn, or pop a bubble.
- **Penrose Tiling's mathematics is used as it is.** The demo's package now
  exports its models, as the puzzles' package exports Sudoku's grid.
- **The second gallery is mostly data.** Its corridor mirrors Chaos's, and its
  room is the same shape, so both now come from shared plans.
- **Thin lines broke into dashes from across the room.** A screen's texture
  had no mipmaps, the smaller copies that the GPU reads from far away.
  `ScreenView` now makes them if you ask (`hasMipmaps`), and every picture and
  panel in the museum does.
- **Shaders now compile in the background.** The Mathematics shaders are longer,
  and on the walk in, the worst frame took 164 ms. An artwork now shows once its
  shaders are ready, and the worst frame is about 40 ms. The Chaos gallery's
  worst went from about 80 ms to 50 ms.
- **It costs no more than Chaos.** With all of it in view at 1920 by 1080, a
  frame takes under 2 ms on the same laptop. Phones and slower graphics chips
  still haven't been measured.

### What the Nature gallery found

- **Nine artworks hang in it.** They're a flock at dusk, rain on a pond, a
  river's old beds, a seed head, jellyfish, a leaf's veins, an animal's coat, a
  slime mould, and frost on a window. You can use six of the pictures
  themselves. For example, you can send a hawk into the flock, or breathe on
  the frost.
- **It's the first gallery upstairs.** The corridor and the room share their
  plans with the ones below, and now take their floor from the doorway.
  Skylights light them, and put patches of sun on the floor.
- **Simulations on a grid draw smoothly.** The coats and the slime mould are
  worked out on coarse grids. The shader blends the cells, so you can't see
  the squares even up close.
- **The tests found what a glance missed.** At times the whole flock had left
  the picture, and slow jellyfish rose out of the top of theirs. The plan's test
  also needed to learn about floors, since one gallery is now above another.
- **One sculpture stopped the page for 0.3 seconds.** The shell needed a shader
  that nothing else used, and you could see it from the stairs. It now compiles
  while the museum is opening.
- **It costs about as much as the others.** With all of it in view at 1920 by
  1080, a frame takes about 2 ms on the same laptop, and the longest frame on
  the walk in is about 50 ms.

### What the Logic gallery found

- **Nine artworks hang in it.** They're the Game of Life along a whole wall, a
  cloth woven by one-line rules, an ant that builds a road, spirals of rock,
  paper, scissors, a maze, sand in a frame that turns over, threads that sort
  themselves, marbles that count, and a map that needs only four colours. The
  last two weren't on the list. You can use eight of the pictures themselves.
- **The room has a shape of its own.** It's wider than it is deep, and lies
  along the south side of the museum. Its corridor runs along the atrium's
  wall before it turns. So its plans are written out, not shared.
  The part of the shared plan that hangs pictures on a wall now works for any
  room.
- **It stands over the front steps.** Seen from the street, the wing had
  nothing under it. The entrance now has a porch, with four stone pillars.
- **Falling sand has a model of its own.** The demos' grains are one colour,
  and these have to keep theirs as the frame turns over, so none of the
  demo's code is here.
- **The sight-line test earned its place.** It found that you can see from
  the Logic corridor right across the balcony into Nature's, which the plan
  had missed.
- **The museum's first frames had too many lights.** Every room is there for
  the first three frames, to cast the sun's shadow, and every light was on
  too. That's more than the 32 that PixiJS 3D shades, so some were left out. A
  visual test drew one of those frames. The lights now follow only the rooms
  that you could see.
- **It costs about as much as the others.** With all of it in view, a frame
  takes about 2 ms on the same laptop, and the longest frame on the walk in
  is about 40 ms.

### What the Night Room found

- **Seven artworks hang in it.** They're the five on the list, and two more:
  lightning, and the tracks that particles leave in a bubble chamber. You can
  use every one of the pictures themselves.
- **The room is a low wing in the garden.** Its doorway was under the landing,
  behind the staircase, until the Film gallery was built. It has grass on its roof, so the tall window over the
  landing still looks out on green.
- **The pictures are the only light.** Each artwork says what colour it glows
  and how brightly, and a light in front of the picture follows it. The
  label and the controls are dark cards with pale letters, because white ones
  would shine brighter than the art.
- **The floor is a mirror without a mirror's cost.** It's dark glass over a pit
  as deep as the room is high, and every picture hangs a second time in the
  pit, upside down. The two share one texture, so no picture is drawn twice.
- **The daylight follows the visitor.** It fades with each step along the
  corridor. A test found that it came back in the middle of the room, which
  is nearer the atrium in a straight line than the way in is.
- **A light that fills a room must not flash quickly.** More than three flashes
  in a second can bring on a seizure. Tests check the fireworks, the
  lightning and the fireflies, and touch the first two as fast as anyone
  could. The fireworks failed at first, so their light now falls slowly while
  the sky is busy.
- **The fireworks have a model of their own.** The demo draws about 2,400
  separate shapes, which is too many for one picture among seven. Here a
  spark's place comes from a formula that the GPU works out.
- **It costs a little more than the others.** With all of it in view, a frame
  takes about 3.5 ms on the same laptop, and half of that is the aurora. The
  longest frame on the walk in is about 30 ms.

### What the Painting gallery found

- **Eight artworks hang in it**, the eight on the list. You can use every
  picture itself but the landscape, which has its seasons beside it.
- **The room looks like a gallery of paintings.** It's right above
  Mathematics and has the same shape, but its walls are deep green and its
  frames are gilt. Both are options of the shared room plan.
- **A painting starts partly done.** Otherwise the first visitor would find
  eight blank canvases. It's then finished, rests for a while, and is wiped
  off for the next one.
- **The painters decide as they go.** The landscape chose all of its 6,460
  strokes as it started, and that held up the walk in for 60 ms. Now each
  painter chooses its next strokes in batches.
- **The small brush looks before it paints.** It tries a few places, and paints
  where the colours differ most. That's enough to bring out the roof, the
  river and the trees, though it was never told what they are.
- **Water carries colour to the edge only if the colour stays in it.** The
  watercolour had no dark rims at first, because its colour settled too soon.
- **Some pictures can't be balanced by sliding their lines.** A test tried
  twelve, and at least one got stuck. After a few seconds, the picture now
  repaints the one block that helps most.
- **It costs a little more than the Night Room.** With all of it in view, a
  frame takes about 4.5 ms on the same laptop. The two paintings made of brush
  strokes cost the most. The longest frame on the walk in is about 35 ms.

### What the Film gallery found

- **Eight artworks hang in it**: the five screens over the valley, and an
  ocean, a city at night and a planet made of noise. You can use every one of
  the pictures themselves. Press on any of the five screens, and you steer
  them all.
- **One model has five views.** The museum used to pass each artwork only its
  own model. Now artworks can share one, which the first of them to start
  creates. The museum updates it once a frame, however many screens show it.
- **The first three screens work as their eras did.** The green lines have
  nothing hidden. The flat triangles are painted from the back to the front.
  The third draws the land in upright columns, on the CPU, with no triangles
  at all. The last two are shaders.
- **The room is a small cinema on pillars in the garden.** You come in behind
  three rows of seats, with the big screen straight ahead. The four older
  screens lead up to it along the left wall, each larger than the last.
- **A dark gallery needs a light trap.** From some places on the balcony, there
  was a line of sight through two doorways into the room. A short wall beside
  the inner doorway hides it, as in a real cinema. The Night Room now has one
  too.
- **The Night Room was too easy to miss.** Its doorway is now to the left of
  the stairs, with its name over it, and you can see both from the front door.
  Its corridor runs straight, and gets dark in half the distance.
- **Closed doors are gone.** Every gallery is open, so the doors, their cards
  and the map's "Opens later" had no more use.
- **It costs about as much as the Night Room.** With all of it in view, a frame
  takes about 3 to 4 ms on the same laptop. The longest frame on the walk in
  is about 50 ms, once, at the corridor's doorway, where the land is worked
  out. If you jump there by the map the first time, the big screen stays dark
  for about three seconds, while its shader compiles. On foot, the corridor
  covers that.

### What the labels needed

- **Visitors said that the labels sounded as if an AI had written them.** They
  were right. The sentences were all short, most labels ended with a twist,
  "nobody" was everywhere, and the titles were slogans.
- **Every piece of text was written again**: the titles, the labels, the panels
  outside the galleries, the controls, the menu and the hints. Titles are now
  the names that a museum would use, such as "Hilbert Curve" and "Murmuration".
  Labels say where an idea comes from, with names and dates.
- **The README says how to write one**, so that a new label suits the others.

### What sound found

- **Every room has a quiet song on the Audio90.** The atrium has wide, slow
  chords, and the corridors with windows have the garden's wind and birds.
  Each gallery's song comes from its theme:
  - **Chaos** has a dripping tap, whose gaps follow the logistic map.
  - **Mathematics** has three glasses, which strike every third, fourth and
    fifth beat.
  - **Nature** has a stream.
  - **Logic** has five lamps that count in twos, each with a note.
  - **The Night Room** has crickets, and an owl once a minute.
  - **Painting** has slow strings and a far piano.
  - **Film** has a projector.
- **One song fades out before the next fades in.** The chip plays one song at a
  time, so they never overlap. A new song waits half a second, so lingering in
  a doorway doesn't keep starting songs.
- **Footsteps need no new data.** The model counts one for each stride, and
  finds the floor's look in the plans. Stone, oak, slate and the Night Room's
  polished floor each have a sound of their own.
- **The menu has two sliders, for the rooms and the footsteps**, and M turns
  all of it off. The browser keeps the choice. On a phone the sound starts off,
  as it does on the other sites. The menu stops the museum's sound, so each
  slider plays a short sample as it moves.
- **It costs almost nothing.** With sound and without it, the built museum opens
  in about 1.5 seconds on the same laptop, and keeps to 60 frames a second.
- **Nobody had listened to it before the review.** The songs were balanced by
  measuring each part's loudness and by looking at their spectrograms. Levels
  and tastes need a pair of ears.

### What touching more of the pictures found

Six pictures that visitors could only watch, or change with a slider, now answer
to a touch on the picture itself:

- **A Hundred Pendulums** come together at your hand, and fall from wherever you
  let go.
- **Harmonograph** draws from where you release the pen. A flick as you let go
  carries on into the drawing.
- **Fern** bends by any of its leaves. A drag changes one of the four rules, so
  every other leaf changes too. Held early on, the fern grows quickly, because
  there was only an empty sheet to hold at first.
- **Pinwheel** has a ring on each answer. The shader used a short cut that only
  works for answers spaced evenly round a circle, so it now follows Newton's
  method for answers anywhere.
- **The Mandelbrot Set** falls toward the place that you touch. Most points lead
  to a plain colour or to solid black, so at first the model looked for a better
  place on the edge nearby. That felt wrong, because the picture went somewhere
  other than where you'd pointed. Now the very place you touch glides to the
  middle, and the fall stops sooner where there's nothing more to see.
- **Sorted Threads** has 12 threads to sort by hand. Afterward it compares your
  swaps with the fewest possible, and with each method's. Some of the colours
  are close, so a thread in its right place joins up with its colour.

Each one goes back to what it was doing once the visitor has left it alone for a
while, so the next visitor finds it as it should be.

### What the Illusions gallery found

The eighth gallery is about seeing itself: nine pictures that the eye gets
wrong. It's on a new lower floor. The stairs down to it start in the entrance
hall. It was called Seeing at first, which said too little about what's in it.

- **Walking is part of three works.** The cat turns into tiles as you walk up
  to it. The eye looks round from one place on the floor, and the triangle
  joins up from another. A flat page could only imitate these. Footprints mark
  the places, on flat stickers. We tried brass rings first, but in a real
  museum they'd trip people up.
- **An impossible triangle has to be built for one eye.** We worked its beams
  out as they'd look from very far away. Then we moved each corner along its
  own line to the visitor's eye, so it looks the same from the footprints. Its three
  colours are flat, because a light would shade the two ends differently and
  show where they really are.
- **An illusion has to work at once.** An early animation toy and a waterfall
  that leaves the rocks drifting both needed patience, and weren't much fun. In
  their places are bars that seem to take steps, and balls that seem to change
  colour.
- **Strong patterns hide a picture better than fine lines.** The cat was first
  hidden behind a town drawn in thin lines, and you could see it from anywhere.
  Now it's made of tiles, each with a bright pattern that averages out to the
  cat's colour there. The patterns are much stronger than the cat, so they hide
  it up close, and they blur away over a distance.
- **Hidden faces show.** At first the beams overlapped, and a thin line showed
  along the edge of each hidden face. Now the beams only touch, and the faces
  that touch are left out.
- **The block's shadows were painted at first.** Each was a picture on its
  wall, made from the same outline as the block. They're real ones now, as
  the end of this section says.
- **The sun shone underground.** The sun lights whatever is outside the part of
  the world that its shadow covers, and the lower floor was outside it. The
  shadow now reaches down that far. Its detail is spread a little thinner, so
  the edges of the sunlight in the atrium moved by a pixel or so.
- **A test for one sculpture shouldn't draw the museum.** Each test of a whole
  screen draws every room, to cast the sun's shadow, and takes about 15
  seconds. The triangle has a small scene of its own instead, which takes a
  fifth of a second.
- **A visitor can slow or stop anything that could make them dizzy**: the
  bars, the balls, the sails, the walker and the drift of the Moiré sheets.
  The wall text says so.

### What reshaping the building found

The first building was made of straight boxes, and most of its rooms were the
same rectangle. Now most of the galleries have a shape of their own.

- **The rooms**: an oval atrium under an arched glass roof, with a flight of
  stairs curving up each side; Chaos in a spiral; Mathematics with ten sides;
  Nature round, under a dome; Film like a fan; the Night Room round, under
  stars; Painting as long as a palace's gallery, under a vault; and Logic and
  Illusions still straight. The corridors curve too, and one ends in a small round
  room.
- **A curve is a bent axis.** A wall is planned as if it were straight, and its
  frame bends it. So a curved room is built with the same walls, floors and
  doorways as a straight one.
- **Seven sculptures change shape**: spheres that hang from the atrium's roof
  and rise into waves, rings and a dome; a solid that melts from one form to
  the next; a sphere that opens and closes; a surface that twists from one
  curve into another; three double pendulums that start together and part; a
  triangle that swings round into a square; and a flower.
- **A colonnade off the Illusions gallery's hall looks three times as long as it
  is**, after the one in the Palazzo Spada in Rome.
- **Eight real works hang in the corridors**, from Wikimedia Commons: seven
  that play on the eye, by Jacob Wexler, Henrique Matos and Gianni Sarcone, and
  a binakol blanket from the Philippines. Op art's most famous painters are
  still in copyright, so we looked for photos that had been released with the
  artist's permission.
- **An S-shaped corridor doesn't hide what's at its end.** From the atrium, you
  can see into Chaos and Painting, far away. With every light in them, that was
  47 lights, and PixiJS 3D shades 32. So the lights over a gallery's pictures
  stay off while it's that far away.
- **A plant and a curved wall could push a visitor through the wall**, and they
  fell to the lowest floor. A test that sprints off the balcony in every
  direction found it. Someone who is wedged now stays where they are.
- **Curves have many more parts.** Opening the museum took 5.6 seconds instead
  of 3.4, because the shade at each point was worked out from every part of the
  building. Now it's worked out from the few that are close, and the museum
  opens in 2.1 seconds.
- **The sculptures have labels**, on small cards that lean back on slim steel
  stands, as in a real museum. The stands are part of the building, so a
  visitor walks round them. The colonnade's sculpture is the only one without
  a label, because a label there would give away how small it is.

### What listening to it found

- **The footsteps were too loud, and some sounds were harsh.** Someone
  sprinting over the atrium's stone was as loud as its music. Footsteps are
  now 4 to 8 dB quieter, and the loudest floor, the stone, came down the most.
- **Harsh meant high.** The birds, the crickets and the ringing glass all had a
  lot of sound between 2000 and 6000 Hz, where the ear is sharpest. The birds
  jumped out most, 8 dB above the rest of the garden. They now sing lower and further off,
  and the glass is struck more softly. In that range, the loudest moments are
  10 to 18 dB quieter in the hall, the garden corridors, Mathematics, Nature,
  the Night Room and Illusions.

### What the Lower Hall and Pixels found

The lower floor was one gallery at the foot of a staircase. Now it has a round
hall of its own under the atrium, with the Pixels gallery off it.

- **The middle of the atrium's floor is glass.** You can walk across it, and
  sunlight falls through it into the hall. From below, you look up past the
  hanging spheres to the roof. The visitor sees both rooms through it, so
  their lights count together. The atrium now has exactly the 32 that PixiJS
  3D shades, and the hall has only two lamps.
- **There are two ways down**, so the lower floor is a loop: the old stairs
  from the entrance, and new ones that curve down beside the grand staircase.
- **The Pixels gallery is a circle drawn in seven squares by seven.** It was
  too gloomy at first. A thin blue line round each step in the ceiling now
  shows its shape.
- **Its six pictures are each about a way to draw with very little**: a
  waterfall where only the colours change, a sunset in 2 to 256 colours, a
  television's beam slowed 2,000 times, a camp fire made of squares of heat, a
  creature that you redraw while it walks, and a town made of 32 tiles whose
  memory you can disturb. All of them work by touch.
- **The oldest trick is still a cheap one.** The waterfall's squares go to the
  GPU once. After that, only its short list of colours changes.
- **An eighth sculpture changes shape**: a fox made of a few large cubes, which
  come apart into thousands and join up again.
- **A real television's lines are too fast to see even 200 times slower.** At
  2,000 times slower, each one takes an eighth of a second, and you can follow
  the spot.
- **Working out the shade is twice as fast**, which nearly makes up for the new
  rooms. On the same machine, minutes apart, the museum opened in 2.0 to 2.4
  seconds before, and 2.2 to 2.4 now. Every new room runs at 60 frames a second.

A first visit found four things to change:

- **A label was half inside a wall.** The test that looks for this missed it,
  because it only checked where the picture is, which is 5 cm out from the
  wall. Now it checks the wall's own face too.
- **The fox's inside jumped as each change ended.** The cubes that are hidden
  are left out, and the list of them was worked out separately for each change.
  Now both sides of every change leave out the same ones, and a test compares
  them. Drawn 1 ms before and after each change, no pixels differ.
- **The town needed a way back.** "Put it right" mends it at once.
- **Georgia looked like a web page.** The signs and titles are now in
  Marcellus, which is drawn after carved Roman letters, and the text is in
  Hanken Grotesk. Both are free to use under the Open Font License.

A second visit asked for two more:

- **The museum's name is in capitals**, on the wall behind the desk and at the
  top of the menu. The browser's tab and the link preview keep small letters.
- **The rabbit and the duck are real shadows now.** The painted ones weren't
  convincing. A spotlight on the wall across the hall shines on the block,
  which is on a turntable, so one shadow changes from a rabbit to a duck and
  back. The visitor can turn it by hand, with the mouse, Space or a finger.
  Left alone, it turns slowly, and lingers at each animal.
- **The hall's east wall is green.** The other lamps light a white wall so
  well that a shadow on it is faint.
- **A second light with a shadow can spoil the sun's.** PixiJS 3D makes its
  shadow maps again when it needs one more, and the sun's was drawn only once,
  while every room was there. So the new lamp is on for those first frames
  too. It makes no difference to the frame time that we could measure.

### What the Sound gallery found

The tenth gallery is off the Lower Hall, to the north east. Its pictures draw
sounds, and you hear each one as it's drawn.

- **Six pictures hang in it**: sand on a metal plate that settles into a new
  figure for each note, a string to pluck anywhere along its length, balls that
  ring on bars that you draw, two copies of a tune that drift apart and meet
  again, a staircase of notes that always seems to climb, and sound bouncing
  round an oval room.
- **A row of pendulums hangs in the corridor**, each with a note of its own.
  They start together, drift into waves, and come back into line. A click starts
  them again.
- **A whisper came out after the first visit.** The room is an oval, and
  footprints marked its two foci. A whisper played when you stood on either. It
  sounded creepy, and it was only a recording that your feet set off: the shape
  of the room had nothing to do with it. It wasn't a picture either.
- **The oval picture does honestly what the whisper pretended to.** It's a plan of
  the same room, with real waves in it. A knock at one focus gathers at the
  other because of the walls, and no rule says that it should. You hear what
  reaches an ear, which you can drag about. The echo has about 60 times the
  power at the focus that any wave has a few steps away. A round room and a
  square one are there to compare.
- **Walls that cut through a grid need care.** At first each cell was either in
  the room or out of it, and the wave crackled as it bounced off the steps. Each
  cell along the wall now counts for as much of it as is open, and the echo is clean.
- **The gallery has to belong in a museum of pictures.** Its introduction used to
  talk only about listening. Now it starts with the machine that first drew a
  voice, in 1857, and the README asks that a picture with a sound is a picture
  first.
- **You hear only the picture you're at.** The museum decides that, not the
  artworks. In the middle of the room, all six are silent.
- **Pictures about sound need the sound on.** A phone starts with it off, so a
  button in these two rooms offers to turn it on. Each picture also shows what
  you'd hear.
- **Sunlight leaked into the pendulums' niche.** The sun's shadow misses walls
  10 cm thick. The niche's are 50 cm.
- **It costs no more than the others.** Everywhere we measured, on the dev
  server and in the build, it runs at 60 frames a second on the same laptop.
- **The map in the entrance ran out of room.** It has a button for each gallery,
  and the tenth reached up into the map's label, where the two flickered through
  each other. A long list of buttons is now in two columns. We measured the other
  88 works with a label, and each has at least half a metre to spare.

### What the Machines gallery found

The eleventh gallery is off the Lower Hall, to the south west. The room has the
shape of a gear, and a picture hangs in each gap between the teeth. The sixth
gap is the doorway.

- **Five machines hang in it, and you work each one by hand**: a clock that
  stops while you hold its pendulum, a cam whose edge you pull into a new shape,
  a lock cut open with four keys to try, balls that fall through pins into a
  bell curve, and legs that walk as you turn a crank.
- **Each machine is worked out, not acted.** The clock's hand moves only as a
  tooth gets past the anchor. The bird's wings follow the rod, and the rod follows
  whatever edge you've made. The key lifts the pins, and the barrel turns only
  when all five joins are level with its edge.
- **A bell curve from real bounces took some tuning.** The balls spread too far
  at first, and with more rubbing they all fell into one bin. The curve behind the
  bins is drawn from how far the balls spread when we measured them, for 4, 8 and
  12 rows of pins.
- **The legs use Theo Jansen's own measurements.** You can make one rod longer or
  shorter, and the machine starts to limp.
- **A wave machine stands in a niche in the corridor**: 61 brass rods on a steel
  wire. You can tip any of them, and it's the rod you touched that moves. The
  wave comes back upside down from the end that's clamped, and the right way up
  from the end that's free. Nothing in the model says so. It works out only how
  the wire turns each rod, and a test checks both ends.
- **The new sounds were far too quiet.** Measured in use, they were at
  -36 to -48 LUFS. They're now at about -30, over a song at -28.
- **The tests of the whole museum were starting all 94 works.** Each took up to
  28 seconds, and one ran out of time. Now they start only the works in the rooms
  that the visitor can see, as the page does, and the images are the same.
- **It runs as smoothly as the others.** Every place we measured runs at 60
  frames a second on the same laptop.
- **Each gallery makes the museum a little slower to open.** This one added
  about a quarter of a second. Half of the work on the soft shade in the
  corners was wasted, on directions that don't count, so leaving those out won
  it back.

### What links to an exhibit found

A link can now open the museum in front of one exhibit. You copy it as you take
a closer look, or from the menu, which has a box to tick for it.

- **The visitor arrives on their feet**, not in a closer look. They can use the
  exhibit at once, and walk away from it into the rest of the museum. The help
  says how to walk, since they haven't come through the entrance.
- **The place to stand is worked out, not written down.** The visitor is straight
  in front, far enough back to see the whole work with its label. In a narrow
  corridor, or behind a sculpture, they're moved to one side. We looked at all
  93 exhibits this way, and three are too wide to be used from there.
- **The real works were offered controls that they don't have.** The help asked
  visitors to drag the controls. It now offers only the closer look.
- **A phone held upright needs work.** A closer look there takes the visitor so
  far back that they're outside the building, and the help is cut off at both
  sides. It was like this before the links. Held sideways, a phone is fine. Fixed
  since, as the next section says.
- **Sculptures don't have links yet.**

### What the first visit on a real phone found

The museum was slow to open on a phone, ran unevenly and made the phone hot.
Walking and turning were too slow there, and the museum couldn't fill the
screen. The times below are from a phone imitated on the laptop, with its CPU
slowed four times. They show what the page does, not how hot a phone gets, so
only a real phone can say whether this is enough.

- **It opens in 4.4 seconds instead of 12.7.** The biggest savings were the shade
  in the corners, which the build now works out, and the shaders, which now
  compile several at a time in the background. Labels and pictures are made as
  the visitor comes near them.
- **It draws far fewer pixels.** In Painting, a frame came to 20 million pixels,
  counting every artwork's own picture, and now comes to 1.5 million. Illusions
  was the worst, at 33 million, and is now under 6.
- **Artworks that the visitor can't see stand still**, even in the same room. Far
  ones are drawn 20 or 30 times a second, with fewer pixels. The moving
  sculptures stop too.
- **The fern shows why some pictures can't have fewer pixels.** Its dots are one
  pixel each, so they grew. It's now always drawn sharply.
- **Everyone now walks at 3.6 metres a second**, up from 2.2. It was for phones at
  first, since a touch screen has no Shift to sprint with. It felt right there,
  so a computer has the same speed. Shift still sprints, at twice the walk, but
  the help and the menu no longer mention it. At that speed a slow frame could
  carry a visitor through a balustrade, so a long move is made in two parts.
- **A drag on a phone turns the view 1.7 times as far** as it did.
- **A phone held upright now works.** The closer look still takes the visitor a long
  way back, and the camera looks through whatever is behind them. The help
  wraps.
- **An iPhone's browser can't fill the screen with a page**, so the button is
  hidden there.
- **Each exhibit and each gallery has a small plate on the wall that copies its
  link.** A gallery's link is new: `/molp/?gallery=painting`.
- **A click now works while the mouse looks round.** A dot marks the middle of the
  view, and a ring opens round it over anything that can be pressed. An
  earlier version of this was turned down, when it was the only way to work the
  controls. Now it's as well as the hand that Space brings out, which hasn't
  changed.
- **A link to an exhibit opens further back on a phone held upright**, as far as
  the room allows, so the whole picture fits. Where the label can't fit as well,
  the visitor faces the picture. They walk up to it to use it.

### Where the museum is served

The museum's address is `yortus.com/molp/`, after its initials. That's outside
`/mvt-games/`, where the other sites are, so a deploy needs two places to put
what it builds.

- **GitHub serves a repo's Pages at the repo's name**, so the museum goes to a
  repo of its own, `yortus/molp`, which holds only the built files. The test
  copy, `zz9`, already works like this.
- **`deploy.yml` builds everything together**, then sends the museum to `molp`
  and the rest to this repo's Pages. So each push to `main` updates both, and the
  link in the navs always matches.
- **`MUSEUM_BASE` says where the museum is.** Without it, the museum is at `molp/`
  beside the other sites, as on the dev server and in the test copy.
- **These have to be set up once, before the first deploy**: the public repo
  `yortus/molp`; a deploy key on it with write access, whose private half is this
  repo's secret `MOLP_DEPLOY_KEY`; and, after the first deploy, its Pages source
  set to the `gh-pages` branch. The repo and the key were set up on 2027-01-01,
  and GitHub set the source by itself when the first deploy arrived that day.
