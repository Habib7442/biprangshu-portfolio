# The walk: cinematic home page

How the 3D home page looks, moves, loads and falls back. Page content is in `PRD.md` 9.1; colours and type in `DESIGN.md`.

Shots 1 to 3 are built, and shot 4 in part. Their camera positions and timings live in `walk/shots.ts`, tuned by eye on a computer but not yet on a real phone. For shots 5 and 6 the values here are starting values. The limits in section 7 are fixed.

## 1. The idea

**One house, one walk, and it is the visitor's own direction.**

The page opens on a floor plan drawn on blue, seen from above. The visitor taps the way their main door faces and the plan turns. As they scroll, that same drawing stands up: walls rise, shutters appear, morning light comes in from the east. They go in through the front door, meet Biprangshu at a window, look down a lane at the kinds of places he checks, and see the house fold back into a finished report.

Three things make it his and not a template:
1. It starts from what he actually works with: a plan, a compass and a door.
2. The light follows the visitor's answer. A door facing east opens into morning sun. A door facing west has the sun behind the house. The site only shows this; it never says one is better.
3. The house looks like it belongs here: red floors, green slatted shutters, blue-washed walls.

**Feel:** an architect's paper model filmed slowly in good light. Matte, clean, exact. Not a game, not glossy, not mystical.

## 2. How it behaves

- Normal page scrolling. The page never takes over the scroll, snaps or jumps.
- A stage fixed behind the text shows the 3D. Text panels are normal HTML over it.
- **Every text panel follows one rule** (`walk/timeline.ts`):
  - When a scene reaches its final view, a **hold** begins: the camera only drifts very slightly and the panel stands still to be read. The next scene starts after the hold.
  - The panel fades in and out by time, in 250ms, never by scroll. It is never left half see-through, and it works the same when scrolling back up. If the visitor scrolls on, the camera waits at the edge of the hold until the panel has gone.
  - A panel with a button holds a little longer. The button can be tapped only while its panel is fully visible.
  - On phones a hold is longer than a normal swipe travels (about 1.1 screens), so one normal swipe never skips a panel. A strong swipe can. The scroll is never locked or snapped.
  - With Reduce Motion the still page shows the text without a fade.
  - The last panel of the walk has no scene after it, so it stays and leaves with its picture.
- Scroll position sets where the camera wants to be. The camera eases towards it, so it feels smooth even when a mouse wheel moves in steps. It settles within about half a second of the scroll stopping.
- On a phone too short to show the whole compass, the page first scrolls normally until the compass and its answer are in view. Only then does the stage hold still and the walk begin, so every direction can be tapped.
- Scrolling back up plays everything in reverse.
- Nothing moves by itself. When the visitor stops, the scene stops, and the phone's battery rests.
- Header, Book button and the phone bar stay available throughout.
- No sound.

## 3. Shots

Length is how far the visitor scrolls, in screen heights. The numbers are in `shotList` in `walk/shots.ts`, in order, and can be changed there:

| Part | Desktop | Phone |
|---|---|---|
| Shots 1 and 2: the house | 2.4 | 2 |
| Hold: "Homes, shops, factories and plots..." | 0.7 | 1.15 |
| Shot 3: Meet Biprangshu | 1.6 | 1.3 |
| Hold: "Meet Biprangshu", with a button | 0.85 | 1.2 |
| Shot 4: out of the house | 0.5 | 0.6 |
| Five holds of | 0.5 | 0.6 |
| Three moves along the lane, together | 0.7 | 0.84 |
| Back to the house, which folds | 0.3 | 0.56 |
| **Built so far** | **9.55** | **10.65** |

Later shots add their own length and a hold for each text panel. Their lengths below do not include the holds.

Shots 1 and 2 share one held stage: 2.4 screens on desktop, 2 on phones. The percentages below are parts of that scroll.

### Shot 1: The drawing (0 to 10%)
- **Before the 3D:** the plan draws itself once in about 1.2 seconds, the outlines first and then the colours. With Reduce Motion it is simply there. The swap to 3D waits until the drawing has finished.
- **See:** the coloured plan from straight above, on the white compass disc, on `wall` blue: red tiles, green windows, marigold door. The first 3D frame has the same colours, size and place as the 2D drawing, so nobody sees the change from one to the other. Both are made from one list of shapes, `lib/house/drawing.ts`.
- **Do:** tap a direction. The house turns in 700ms. The picture starts facing east, but booking is told a direction only if the visitor tapped one.
- **Text:** H1, one line, Book, WhatsApp, "Which way does your main door face?"
- **Camera:** directly above, long lens so it looks flat.

### Shot 2: The plan stands up (10 to 100%)
- **10 to 45%:** the disc, letters, ticks, marigold circle and arrow fade away (gone by 40%) and the house stands on plain blue ground, a little deeper than the page. Only a thin white ring with four pointed marks stays.
- **10 to 25%:** the camera begins to tip. The buttons fade before the house reaches them. **The H1 moves up and passes behind the house and the disc.** It is normal HTML under a see-through canvas. On phones it holds its place under the header first, and the house rises in front of it.
- **20 to 60%:** walls rise in a wave that starts at the front door and crosses the house. They settle softly, with no bounce.
- **35 to 65%:** the red tiles lift slightly and settle in a ripple from the door. The green shutters swing into place. The drawing's lines fade as the furniture replaces them.
- **55 to 80%:** furniture rises, small pieces last. Two steps, two pots and a planter stand outside the door. The morning sun comes in low from the east-north-east with long soft shadows.
- **80 to 100%:** the camera glides to a low three-quarter view and slows down.
- **Camera:** it swings round so the front door is in view for all 8 directions. Of the two sides of the door it takes the one where the sun comes in from the side, so some walls are lit and the shadows show. The ring swings with the picture and the sun stays in the east. On desktop the house ends in the right 60 to 65% of the screen, seen from 36 degrees through a long lens. On phones the whole house fits with a small margin.
- **Text:** one sentence on what he does, which fades in when the house has reached its last view and holds there. On desktop it is 44px heading text straight on the blue ground on the left, half way up, and never touches the house. On phones it is a white panel just above the bottom bar. On the still page the same sentence is a white band under the hero.
- **This is the moment people remember.** Give it the most tuning time.

### Shot 3: Meet Biprangshu (desktop 1.6, phone 1.3)
- **0 to 25%:** the hero text leaves first. The camera drops in one curve to eye level (1.55 m) in front of the marigold door. The door, which stood open in shot 2, swings shut on the way.
- **20 to 36%:** the door swings open. Morning light falls through it onto the red floor.
- **35 to 60%:** the camera walks in and turns slowly to the left, towards the living room side window. Its shutters are closed, with thin lines of light between the slats.
- **58 to 81%:** the shutters fold open into the room, left first, then right. As they open, sunlight falls across the wall in soft slanted bands and a bright patch lands on the red floor.
- **80 to 100%:** the camera settles straight in front of the window. Then the text fades in. His portrait stands behind the sill on plain `wall` blue, with an open shutter flat against the wall on each side. Only the window, the wall and the floor are in this view.
- **Path:** the path belongs to the house, so it is the same for all 8 directions (`walk/meet-path.ts`). A unit test keeps it clear of walls, door, pots and furniture, and limits how fast it turns.
- **The window** is 2.0 by 1.9 m here, taller than in the drawing. It changes behind the shut door, where nobody can see it, so shots 1 and 2 and the 2D plan keep the drawn size.
- **Frame and sill:** a white frame on all four sides and a deep white sill, which hides the straight lower edge of the photo.
- **Shutters:** two leaves on each side that fold together (`shutterFold`). Open, they lie almost flat against the wall on desktop and more angled on phones, and never cover him. A unit test keeps them clear of the wall, the furniture, each other and the camera.
- **Furniture:** behind the shut door, with the window, the sofa, armchair, low table, rug and plant move to the left of the room (`moves` in `walk/meet-path.ts`), so they are seen on the way in but not in the last view. The hero and the 2D plan keep their places.
- **Light:** outside, the sun stays in the east. Inside, the light belongs to the scene and not to the real sun (`walk/room-light.ts`), so the room is the same bright morning for all 8 directions. A wall in the sun is about `#f7f8fa`, in the shade a cool blue-grey of about `#aebfd6`, never beige.
- **Sides:** he looks to the right, so on desktop the window is on the left and the text on the right. On phones the window sits above the text and takes its size from the space there, so a longer text never covers him. The text holds still, 16px above the phone bar. Reaching its button with the keyboard moves the page to the end of the shot.
- **Text:** "Meet Biprangshu", one line, room for 3 to 4 lines of his own story (`story` in `lib/settings.ts`, hidden while empty), and a link to his page.
- **Portrait:** one real photo, read from `portrait` in `lib/settings.ts`. The original is in `assets/portrait/`, outside `public/`. After replacing it, run `npm run portrait`: it crops, cleans only the cut-out edge, and writes web versions of at most 120 KB, never larger than the original. Never flip, stretch, recolour or retouch him. No light or tint of the scene touches the photo; the soft shade of the window frame falls on the blue behind him only. The same photo is in the HTML with proper alt text.
- **No photo:** the shutters open to plain blue and the page shows the text only. Never use a stand-in person.
- **Still version:** the flat shuttered window beside the same text, on the same sides.

### Shot 4: What do you need checked? (desktop 4.0, phone 5.0, holds included)
Built, all five stops. `docs/reference/lane-look.png` was the target; it is never shown on the site.

- **Out of the room:** his shutters close, then the camera pulls back and rises through the open top of the house in one curve, to a three-quarter view from 28 degrees (phones 30) and 22 degrees beside the front. It never changes height, angle or lens after that. A unit test keeps it clear of the walls.
- **The lane** runs in front of the buildings and turns with the house, so all 8 directions work. The camera only slides along it, eases down at each stop and almost rests. It looks from the side of the door with the better morning light, as in shot 2.
- **One movement for each stop:**
  1. **Home:** the house we just left. The front door opens.
  2. **Shop:** open front, wooden counter with a cash box, shelves with a few plain boxes. Its top is open like the house's, or the shelves could not be seen from the camera (the reference has a roof). The green striped awning with round scallops rolls out.
  3. **Factory:** a long shed with a sawtooth roof, four copies of one muted green machine, and plain crates with one line across. The tall roof windows face the camera from either side. The front wall slides down into the ground.
  4. **Plot:** a dashed boundary, two trees and a marigold measuring tape. Our own floor plan, with its doors and windows, draws itself on the ground in white. It uses the same shapes as the 2D drawing.
  5. **Online:** the camera glides back while the lane fades out. The house folds flat into its plan on a sheet of paper, beside a phone.
- **The online stop** (`walk/table.ts`) has the light of the hero: the same bands of morning light, now over paper and ground, and a soft deep-blue shade round the paper and the phone. The plan ends at 80% of its size, so the paper has a margin and the phone has room while the camera stays where it is. Once it is flat the whole house is hidden and one clean drawing takes its place. The phone shows a plain head-and-shoulders shape and a red button: never a real face, logo or text. Shot 5 begins with this sheet.
- **Furniture:** the drawn furniture and window come back while the house is far out of sight.
- **Speed:** a quick scroll or a tap on a far stop can't make the camera race: each move takes about a second, the way back almost two (`moveSeconds` in `walk/lane-path.ts`).
- **Text:** one white panel that stays in its place, on the left on desktop and above the phone bar on phones. The heading shows on the way out, then the text of each stop. Only the text changes, in 200ms. Holds here are shorter than a swipe, which is fine because the panel never leaves.
- **Stop words:** Home, Shop, Factory, Plot, Online in one row under the text. The current one is bold with a marigold line. Each is a button with a tap area of at least 44px, and takes the visitor to its stop.
- **Still version:** the five services as rooms of one plan (`DESIGN.md`, Service rooms), with the same texts and links.

### Below the walk
Until shot 5 is built the walk ends on blue. The quick action bar stands on the same blue, and the last shadows fade out just above it, so no edge shows. White begins with "Packages and fees". A "Skip the walk" link leads there; it is seen only when reached with the keyboard. The sections below are laid out only when they are nearly in view (`content-visibility`), so they don't slow the start of the walk.

The words, prices and cities are in `lib/content/local.ts`, with the field names of `schema.sql`. Prices, what is included, three answers and the contact details come from Biprangshu's listing on astrokraft.online; he still has to confirm them. `lib/content/samples.ts` fills empty lists in development only, and tests keep it out of the build.

### Shot 5: The report (1.0)
- **See:** the sheet from above. Plain pencil circles and lines draw themselves on the plan. No readable advice, because that would be inventing his.
- **Text:** "How a consultation goes", 4 steps.
- **Out:** the sheet grows until its white fills the screen and becomes the white background of the rate card. The stage then stops drawing and frees its memory if the device is short of it.

### Shot 6: Evening (1.0, at the end of the page)
- **See:** the same house from three-quarter view at dusk. Ground and sky in `neel` tones, windows and doorway lit marigold, the visitor's chosen direction still set.
- **Text:** "Ready to have your space checked?" Book, WhatsApp, office address.
- **Camera:** one slow move closer as the visitor scrolls.

## 4. The model

Built from measurements in code, not from a downloaded 3D file. One file, `lib/house/plan.ts`, holds the measurements. The 2D drawing and the 3D house both read it, which is why they line up and why there is almost nothing to download.

Units are metres. Centre is 0,0. X runs left to right and Z runs top to bottom on the drawing, with the front door on the top edge.

| Part | X | Z |
|---|---|---|
| Whole house | -5.25 to 5.25 | -4.25 to 4.25 |
| Living room (red floor) | -1.75 to 5.25 | -4.25 to 1.5 |
| Bedroom | -5.25 to -1.75 | -4.25 to 0.5 |
| Bathroom (blue tiles) | 2.25 to 5.25 | 1.5 to 4.25 |
| Kitchen and dining | the rest | the rest |
| Front door | centre 0, 1.7 wide | -4.25 |
| Bedroom door | -1.75 | -1.4 to 0 |
| Living to dining opening | -1.1 to 0.5 | 1.5 |
| Bathroom door | 2.25 | 2.1 to 3.3 |
| Windows | front -4.3 to -2.7; back -3.0 to -1.2 and 3.3 to 4.3 | sides: left -3.0 to -1.3 and 1.6 to 3.0; right -2.4 to -0.4 |

- Walls 2.7 high and 0.35 thick outside, 0.25 inside. Doors 2.1 high. Window sills at 0.9, tops at 2.1.
- The portrait window for shot 3 is the right-hand side window (right -2.4 to -0.4). In that shot its sill is at 0.45 and its top at 2.35.
- A thin red band, 0.3 m high, runs round the outside walls of the house, the shop and the factory. The 2D plan does not show it.
- No roof on the house, like an architect's model. In shot 6 a flat roof slab lowers into place so the windows can glow.
- Furniture is simple blocks: bed, sofa, table, stove counter, dining table and chairs. The lane adds the shop, the factory, the plot and four trees.

Everything sits in one group that turns with the chosen direction, including the lane and the camera path. The sun and the compass letters stay fixed to the world. That is what makes the light change with the visitor's answer.

## 5. Light and surface

- Flat colours from `DESIGN.md`. Matte. No photo textures except the portrait, no reflections, no glow, no blur, no film grain.
- Three lights: soft light from the sky, one sun, and the marigold windows at dusk (coloured surfaces, not real lights).
- The sun is low in the east-north-east in shot 2, 27 degrees up at its end. It is high by shot 4 and gone in shot 6.
- `docs/reference/hero-look.png` is the target for light, shadow and contrast. It is never shown on the site.
- White walls are a clean, very slightly warm white in the sun (about `#efebe6`), never pure white. A floor in full sun is exactly its token colour. Shade is bluish: deeper blue on the ground, deeper red on the red floor, never grey.
- No tone mapping, because it would shift the token colours.
- Soft shading in corners, at the foot of walls and under furniture is worked out once from the plan (`walk/stored.ts`) and read as a small picture. Both levels have it.
- Each building on the lane has its own small pictures for soft shading and the stored sun (`walk/grounded.ts`).
- Full level: one shadow map from the sun, redrawn only when the house, walls or sun move. Light level: the sun's shadow on the floor and ground is worked out once for each direction and stored, so weaker phones keep the look.
- Soft bands of shade lie across the open ground, along the sun. They fade out below the header. On desktop a band that would lie under the closing text moves to the nearest free place, and the house's shadow fades out before it reaches the letters.
- The ground is the page itself: the 3D draws only what darkens it, so there is no visible edge. The header takes the same colour.
- If something has to go to stay inside the limits, remove small objects, never the light or the shading.

## 6. Three levels

| Level | Who gets it | What they see |
|---|---|---|
| **Full** | Desktops and recent phones | Everything above |
| **Light** | Weaker phones | Same shots, stored sun shadow instead of a shadow map, fewer trees and no small furniture, lower sharpness |
| **Still** | Reduce Motion on, data saver on, no WebGL, very little memory, the 3D file fails to load, or `cinematic_home` off | The designed 2D page: the turning compass drawing, shuttered window, service rooms, steps and an evening picture. Normal page length |

- The still level is built first. It is the page the server sends to everyone; the walk is added on top.
- Start at a level from what the browser reports, then watch the real speed. Below 45 frames a second for two seconds: lower the sharpness, and only if that is not enough drop to light, because losing the shadows shows far more. Below 25, do both at once. Still under 30 on light: finish the shot and switch to still.
- If the graphics context is lost, show the still level without an error message.
- Changing level must not move the page under the visitor's finger. Reserve the walk's height only once the walk is ready and the visitor is still at the top. If they have already scrolled, keep the still page for that visit.

## 7. Limits

| | Full | Light |
|---|---|---|
| Speed | 60 frames a second | 40 or more |
| Triangles | 60,000 | 25,000 |
| Draw calls | 60 | 35 |
| Sharpness (pixel ratio) | desktop 1.5 to 1.75, phones 2 to 2.5 | phones 2 |
| Sharpness of the first, flat frame | 1.5 to 1.75 | 1.25 |
| Sharpness after a slow-down | desktop 1.25, phones 1.5 | same |
| Shadow map | one, 1024px | none |
| 3D code, compressed (gzip) | 175 KB in five files, all after the page has loaded | same |
| Pictures for the walk | portrait only, 80 KB | same |

Measured on Dec 26, 2026 with version 0.188 of three.js: the parts needed come to about 115 KB compressed. React Three Fiber, GSAP and a smooth-scroll library would have brought the total to about 257 KB, so they are left out. Scroll reading, easing and the shot list need only a small amount of our own code.

Loading order:
1. HTML, fonts and the 2D plan. The page is complete and usable.
2. After the page has loaded and the browser is idle, or at the first scroll or compass tap, fetch the 3D file.
3. Build the scene out of sight, draw one frame, then swap it in for the 2D plan at the same position. Build it in short steps with a pause between them, so a slow phone can still answer a tap.
4. When the visitor starts to scroll, build the room for shot 3, also in short steps. Then fetch and build shot 4. Until then they cost nothing, and the walk waits at the end of the shot before.
5. Fetch the portrait only when the walk is close to shot 3, or, in the still version, when the window is close to the screen. Until it arrives the window shows plain blue.

If the hero no longer fills the screen when the 3D is ready, for example after reloading further down, the still version stays, so the page never moves under the visitor.

After an update nobody keeps the old scene: the 3D file has a new name with each build, browsers must ask before reusing the home page, and a page brought back from an old tab or with the back button checks the build and reloads once if it is old (`components/home/new-build.ts`).

Rules that keep it smooth:
- Draw only when something changed. Stop fully when the stage is off screen or the tab is hidden.
- Build all shapes once at the start. Create nothing while scrolling. The moved furniture of shot 3 is a second, ready copy of the pieces; the walk only switches which copy shows.
- Join shapes that share a colour, and repeat trees and chairs as copies of one shape.
- Never make React re-render on scroll. The walk reads the scroll position itself.
- Use the phone's largest screen height for the stage, so the address bar sliding away doesn't make it jump.
- Release all graphics memory when leaving the page.

## 8. How to structure it

- **Shot list as data:** each shot has a start, an end, camera position, look-at point, lens, sun position and which parts are up. The code reads the list. Tuning means changing numbers, not code.
- **Tuning view:** in development only, `/?tune=1` shows the current shot, camera numbers, frame rate, draw calls and triangles, with a slider to move through the walk.
- **Phones have their own camera numbers.** A tall screen needs the camera further back and the subject in the upper two thirds.
- **Text panels** sit on a plain `paper` block so they stay readable over any frame. Text never sits directly on the moving scene, except the closing text of shot 2 on desktop, whose ground is kept free of shadow, and the H1 in shot 1, which has flat blue behind it and which the house then covers on its way up.

## 9. Access and search

- The stage is hidden from screen readers. The HTML tells the whole story in order.
- The compass is real buttons on top of the stage, not shapes inside it.
- Tabbing to a link in a later panel scrolls there normally and the camera follows.
- Headings, links and text are in the first HTML response.

## 10. Done when

Tick a line only when it is true for every shot. Tests so far cover shots 1 to 4 on a computer.

- [ ] The change from 2D drawing to 3D can't be seen.
- [ ] All 8 directions work in every shot: the door is lit differently, nothing goes through a wall, and the portrait is well lit in each.
- [ ] Scrolling fast to the bottom and back shows no blank frames or jumps.
- [ ] Meets the limits in section 7 on a budget Android (about ₹10,000 to ₹12,000), an iPhone 12 or similar, and an ordinary laptop.
- [ ] Lighthouse mobile is 85 or more, and the 3D file is not in the first load.
- [ ] Reduce Motion, data saver, blocked 3D file and lost graphics context all give the still page.
- [ ] Turning the phone or resizing the window keeps the visitor at the same place in the story.
- [ ] Someone who doesn't know the project can say what he does and find the Book button within 10 seconds.
