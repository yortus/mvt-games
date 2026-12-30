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

**Status:** proposed, not yet built.

**Written:** 2026-12-28, on `vnext` at `22b9355f`, from the code of the
demos' Gallery, the site kit's showcase parts, the game kit's game page and
PixiJS 3D 0.1.0's own guide. This proposal doesn't include any
measurements. The questions that need them are in the spike (stage 0).

**Related:**
[the demos' Gallery](../../packages/sites/demos/src/showcase/),
[Building a Showcase](../../packages/sites/site-kit/src/showcase/README.md),
[a standalone game's page](../../packages/games/game-kit/README.md#a-standalone-game),
[`@mvtjs/pixi-3d`](../../packages/libraries/pixi-3d/README.md),
[the originality rules](../../packages/sites/arcade/src/entries/README.md#originality),
[106](../archive/106-showcases-as-a-site-mode.md) and
[108](../archive/108-showcases-out-of-the-entries.md) (how the showcases
came about).

**Terms.** A **gallery**, in lower case, is one themed room of the museum.
The demos site's own showcase is always "the demos' Gallery" here.

| # | Decision or recommendation | Section |
| --- | --- | --- |
| 1 | Make it a site of its own, `packages/sites/museum/` (`@mvtjs/museum`), served at `/museum/` | 3 |
| 2 | Choose another public title before it opens. A Museum of Computer Art already exists | 3.3 |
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

Here are some to start from. I haven't searched for any of them yet:

- The Museum of Moving Pictures by Numbers
- The Museum of Living Pictures
- The Museum of Calculated Art
- The Computed Art Museum

Until then, this proposal and the code can just say "the museum". The title
appears in only a few places, such as the entrance wall and the page's
title, so a late change is cheap.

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
and you see the same museum. A link such as `/museum/?ticket=4217` shows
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
Room's doorway is beneath the landing. It's low, dark and easy to miss.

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
| Mathematics | A glass Klein bottle, and a Möbius band |
| Logic | A cube of cells that grows by a rule, one layer at a time |
| Nature | A seed head with its spirals of seeds, and a shell |
| Painting | A torus knot covered in brush strokes |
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
- Falling sand*, in a frame that you can turn over
- Threads that sort themselves by colour, one swap at a time

### 5.4 Nature

Your notes left this one open. I'd fill it with things that grow, flock and
flow:

- Coral* that spreads across its frame
- A flock at dusk*
- Seed heads, where one slider changes the angle between seeds
- Frost that creeps in from the edges of a window
- Rain on a pond, with ripples that cross. You can touch the water
- Leaf veins that grow towards the light
- Slime mould, finding the shortest way between crumbs
- Animal coats, from spots to stripes on one slider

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

The panel is a Pixi view on a small stand below the frame. The demos have a
Pixi slider already, in Boids, which is a good start for the one here.

### 6.3 Coming close

There are three distances:

1. **Across the room**, you see the pictures move.
2. **Within a step or two**, you can read the label. The panel lights up,
   and the pointer works on it and on the picture.
3. **Stepped up**, with the primary button, the camera glides in until the
   picture and its panel fill the view. Up and down choose a control, and
   left and right change it. The secondary button steps back. So a
   keyboard or a gamepad can do everything that a pointer can.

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
panel, from the hint that shows when you're close. The map's menu lists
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

0. **A spike, to decide whether to go on.** Build one bright room and one
   dark room, joined by a staircase, with grey boxes for most of the
   detail. Hang ten artworks, including two fractal shaders. It answers
   these questions:
   - How many artworks can run at once at 60 frames a second, on your
     machine and on a phone?
   - Does climbing the stairs feel good, and does the atrium look as grand
     as it should?
   - Which answer to the tone curve looks right (section 8.4)?
   - Is a label comfortable to read?
1. **The building.** The museum's package and page, floors and flights for
   the walker, the rooms you could see, and the entrance, atrium and one
   corridor. Its other doorways are closed off, with a sign.
2. **Artworks.** The `Artwork` type, frames, labels, the controls panel,
   stepping up, and standing still. Three artworks prove it.
3. **Chaos, then open.** The first full gallery, the desk and ticket, the
   map, the final title, a link preview and the nav's link. This is the
   first version for the public.
4. **A gallery at a time.** Mathematics first, since Penrose Tiling's
   mathematics is ready. Then Nature, Logic, the Night Room, Painting and
   Film. Film comes last because its later screens are the hardest work
   here. Each gallery brings its corridor's sculptures with it.
5. **Sound.** Footsteps that change with the floor, and a quiet sound for
   each room, on the Audio90.

## 12. Open Questions

1. **What's the title?** Section 3.3 says why "Museum of Computer Art"
   isn't free. It's needed by stage 3, not before.
2. **Should the ticket be the seed?** I recommend yes. The alternative is
   one museum that looks the same for everyone.
3. **Should the museum have the sites' nav across the top?** I recommend a
   full window with its own small menu, and a link to it from the other
   sites. The nav would keep it closer to its siblings, but it spoils the
   illusion.
4. **Is Mathematics the right second gallery?** Nature has just as much
   code to start from, if you'd rather see it sooner.
5. **What happens to artworks on a slow phone?** The spike may find that
   only one or two can run at once. The others could stand still, or tick
   in turn at a lower rate.
