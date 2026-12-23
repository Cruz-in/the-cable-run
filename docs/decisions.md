# Decisions log

- **Dec 8:** Chose Option 4 (Ultimate Cable Guide), done as a website instead of a poster. Teacher approved; hand-in is a link.
- **Dec 8:** Go past Option 4 for safety ("110%"): add wireless, all 7 goals, and Option 3's four scenarios.
- **Dec 14:** Build order is make it exist (content, plain HTML), check against the rubric, then style, then 3D.
- **Dec 14:** Plain HTML/CSS/JS only; the teacher reads the code.
- **Dec 14:** 3D will use Spline (Cruz wants to learn it for client sites). Spline's hosted connection:
  `https://mcp.spline.design/mcp`. The downloaded Windows desktop app showed "Unknown publisher", so don't run it;
  use the hosted connection instead.
- **Dec 15:** Not using CRUZ. branding; the site gets its own identity, still portfolio-worthy.
- **Dec 15:** Reviewed by a council of agents (accessibility, visual, code, performance, skeptic). Fixed: wording errors
  (EMI, modulation, attenuation, goodput), card hover bug (reveal now uses `translate`), contrast, focus ring, 44px
  targets, print, removed blur filters and unloaded Inter font, removed `!important`s.
- **Dec 15:** First styled version was called "AI slop". Rebuilt in the Stripe style: light page, diagonal slab,
  floating cards, dark rooms.
- **Dec 15:** IDs for one-off parts, classes for reusable parts (Cruz's rule).
- **Dec 15:** Content expanded to every topic in detail with checked specs (Wi-Fi 7 ~46 Gbps theoretical; Cat 8
  25/40 Gbps to 30 m at 2000 MHz; OM3/OM4 300/400 m at 10 Gbps).
- **Dec 15:** Linked to Unit 4 class notes: MAC details (IEEE assigns the OUI, other formats and names), hierarchical
  model tiers in scenarios, home router = router + switch + access point.
- **Dec 15:** A 20-second cable cutaway animation was made as an extra (Motion); it's separate from the site.
- **Dec 15:** Fresh build chosen from three pitches: **The Cable Run**. One cable runs down the left of the page and
  changes with each medium (jacket → twisted pair → noisy copper → coax → fiber with light pulses → radio → RJ-45 jack
  at the NIC). Section titles hang off it like cable labels. Files: `index.html`, `style.css`, `script.js`.
  Added a Reflection section (draft in Cruz's voice; he should rewrite it in his own words). Spline 3D hero not built yet.
- **Dec 15:** Restyled after Cruz shared a reference shot ("very good but kinda bland"): stone-grey page with rounded
  floating panels, a full-bleed SVG hero scene (white cable splitting into its pairs, glowing fiber) with frosted-glass
  cards, pill header, Outfit font (Google Fonts). The cable now runs in the margin beside the panels. Added diagrams for
  differential signalling and single-mode vs multimode, and the header marks the current section.
- **Dec 15:** Spline's hosted connection couldn't be signed in from this session, and the Spline desktop app is still
  off the table (Defender: unknown publisher). Built the hero cable in **Three.js** instead (`hero-3d.js`): jacket with
  a clean cut, the Cat 6 plastic cross, four twisted pairs at different twist rates with copper tips, and a glowing fiber.
  Three.js (r170) loads from the jsDelivr CDN, only on screens 960px and wider, after the page has loaded. Phones,
  no-WebGL browsers and offline visits keep the drawn SVG scene. Reduced motion draws one still frame.

## 2026-12-15 — Motion overhaul and the page-long 3D cable

- Hero rebuilt after the Dribbble reference (Orizon Design, "New Way Of Living"). Credit it in the portfolio write-up.
- Loading intro once per visit; panels glide in from alternating sides; titles reveal word by word; scenarios scroll sideways on big screens. All motion respects reduced motion, and a pause button stops it.
- Page cable: tried a Three.js cable (laggy) and then an SVG cable weaving between panels. Cruz chose to keep the original straight CSS cable in the margin.
- Panels are 88% white so text keeps 7:1 contrast even with the dark cable right behind it.

## 2026-12-15 — Ethernet colour theme and smoother motion

- Theme: the four T568B pair colours. Orange = copper, brown = coax, green = fiber, blue = wireless. Every other section takes one of the four as its accent. Bright versions decorate; darker "-text" versions are used for any coloured text (7:1).
- Motion: hovers no longer snap. Rows slide over and grow a pair-coloured bar, cards lift on a spring curve with a coloured strip sweeping across the top, links get a sweeping highlight, quiz answers slide open. Easing tokens: --ease-spring (overshoot) and --ease-smooth. All movement is inside prefers-reduced-motion: no-preference.

## 2026-12-16 — Design pass and full-screen hero

- Archivo replaces Outfit (wide letters for headlines, narrow for the cable print); patch-panel grey replaces cream.
- The plain cable carries printed jacket text, and each section is labelled by its length mark along a 100 m run (100 m = the copper Ethernet limit) instead of 01/02 numbers.
- Hero is now one full screen: headline, one paragraph, Start reading, and the pause switch. The app-window frame, cards, icon rail, chapter tab and badge were removed as clutter (and the intro card was hiding the paragraph). The header floats over the page from the start.

## 2026-12-16 — 3D hero: a tangle of network cables

- Based on a product photo Cruz liked (tangled cables, zip tie, clear plugs). The photo used SATA cables, which are for hard drives, so the 3D uses networking cables instead: Cat 6 patch cables with clear RJ-45 plugs (8 wires in T568B order, gold contacts), coax with an F-connector, and OM5 fiber with an LC connector. Jackets carry real-style printing.
- Wide screens get a dark studio backdrop; phones keep the drawn scene.

## 2026-12-16 — Dark theme across the whole site

- Cruz liked the dark studio landing page, so every section now uses the same charcoal: page #141518, panels #1e1f23, white headings, #e4e6ea body text. The Ethernet colours stay as accents, lightened for text so they pass 7:1 on dark.
- Phones get the studio backdrop in the hero too (the drawn cable stays, the dusk sky is hidden).
- Contrast scan: 731 text elements, all pass AAA after fixing the PoE bars and the "swapped" note.

## 2026-12-16 — 3D cables on phones, cursor sway

- The 3D tangle now loads on phones too, smaller and centred between the headline and the paragraph. To keep it light there: 1x pixel ratio, no antialiasing, low-power GPU hint, simpler tubes (140x10 segments instead of 320x20).
- The bundle leans gently towards the cursor or finger: the pointer position is only stored when it moves, and each frame eases 5% of the way towards it. Off for reduced motion and when paused; nothing renders while the hero is off screen.

## 2026-12-16 — Cables bend one by one

- Each cable now bends on its own instead of the bundle turning as one solid block. A small vertex-shader change moves each point of a cable by its "swing", scaled by its distance from the zip tie (the tie stays fixed, the ends move most). Plugs follow in JS.
- Each cable has its own spring (different stiffness and lean direction). Scroll movement reaches each cable 4 frames after the previous one, so they swing one after another; the cursor sets where they lean.
- Turned up: scroll push x2.7, looser damping, a hand-picked stiffness, direction and scroll delay per cable (0 to 20 frames), and each cable has its own slow idle drift so they never move in step. Swing is capped so a fast scroll cannot tangle them.
- Scroll push lowered to 0.07 (cursor and idle drift unchanged). Every cable now starts far below the screen (y = -20), so the cut ends are never in view on any screen size.

## 2026-12-16 — Smooth hovers (matching the Treaty One site)

- Cause of the snapping: the scroll-reveal transition (opacity, translate, blur) replaced the hover transition on cards, uses, quiz questions and scenarios, so their lift, shadow and strip jumped. The reveal stagger delay (up to 0.56s) also delayed hovers, then they jumped.
- Fix: one transition list holds both the reveal (delayed through a --d variable) and the hover properties (no delay). Tiers got the same.
- Hover curve is now --ease-glide, cubic-bezier(0.16, 1, 0.3, 1), the curve from Cruzs Treaty One site: starts at once, glides to a soft stop. It replaces the ease-in-out curve on hovers. Link and fact underlines now fade in instead of appearing.
- Scroll sway made subtle: push 0.03 (capped at 30 px a frame) and damping raised to 1.7 x sqrt(stiffness), just under critical, so a scroll gives one soft swing that settles instead of repeated flapping.
- Scroll sway removed at Cruzs request. The cables still lean towards the cursor and drift on their own at rest.

## 2026-12-16 — Cables no longer clip through each other

- The hand-placed paths crossed through each other. Now untangle() runs once on load: each cable becomes a chain of points 0.12 apart (plus points where its plug sits), and 30 rounds of "push overlapping points apart, then smooth" separate them. Points in the zip tie and far below the screen are pinned. Measured: tightest gap between any two cables 0.046 units (positive = no overlap), about 65 ms once on desktop.
- The ring of slots in the tie widened (0.30 to 0.36) so the thickest cables fit side by side; the tie band grew to match.
- Sway: all cables now lean the same direction, so neighbours bend together instead of into each other. They still move one by one through different spring stiffness and a small per-cable drift.

## 2026-12-16 — 3D coax cut-away

- The flat coax cross-section became a 3D stepped cut-away (coax-3d.js), modelled on the two reference photos Cruz sent: the cable runs in from the right edge of its card and is stripped back one layer at a time: jacket, braided shield, foil shield, dielectric, centre conductor. Radii to scale for RG-6.
- The key now lists five layers (shield split into foil and braid, as RG-6 has both), numbered from the centre out, and numbered markers follow each layer in 3D. The markers are aria-hidden; the key is the accessible text.
- Loads only when the coax section is within 400 px of the screen, renders only while visible, 1x pixels on phones, still with reduced motion. Without WebGL the flat drawing (updated to five rings) stays.
- Rework: the canvas now reaches the right edge of the screen (sized in JS, camera view offset keeps the cut end centred on the card). Scrolling drives it: the intact cable slides in from off screen, then the jacket, braid, foil and dielectric pull back one after another; markers fade in as each layer is uncovered. Progress runs from the pictures middle entering the bottom of the screen to a third of the way down.
- Brighter, more realistic: exposure 1.35, key/fill/rim lights, a brighter studio reflection, solid cut faces on every layer, sheen on the foam, bumps on the braid and foil, real-size jacket print.

## 2026-12-16 — 3D fiber cut-away; one shared script

- coax-3d.js became cutaway-3d.js: one script for both cut-aways, each cable defined as a list of layers. Everything else (studio light, slide-in, peel, markers) is shared.
- Fiber: single-mode patch cable with a yellow jacket, aramid yarn, coating, then the bare glass. Core and cladding are one strand, so they are not stripped apart: the core glows green through the clear cladding, with pulses of light running along it and a glow out of the tip. Not to scale (caption says so).
- Slowed both cut-aways: the slide and peel follow the scroll over a longer stretch (0.8 of a screen) and glide to catch up instead of jumping with each scroll flick; the roll, turn and fiber light pulses run about a third slower.
- Still too snappy (the card is short next to the screen, so the whole animation fit in a few wheel clicks). Now the picture pins near the top of the screen inside a taller track and the stripping is scrubbed through about one screen of scrolling. Reduced motion and no-JS: no pinning, no extra height.

## 2026-12-16 — OSI layers open for detail

- Each OSI layer is now a <details>: what it does, its TCP/IP layer, data unit (PDU) and real protocols/devices. Transport explains TCP vs UDP. The intro adds encapsulation and the four-layer TCP/IP model. Works without JS; slides open like the quiz.

## 2026-12-16 — 3D Ethernet cut-away

- The copper sections "Inside a Cat 6 cable" list became the third 3D cut-away: a blue Cat 6 UTP cable that slides in, then the jacket and the spline pull back to show the four twisted pairs and the copper ends. Each pair twists at its own rate (lay lengths 0.9 to 1.4), matching the crosstalk explanation on the page. Not to scale: the wires are drawn bigger. The STP shield is a note under the key, since this cable is UTP.
- cutaway-3d.js gained two kinds of part: crosses (the spline) and parts built once in place (twisted wires, copper ends). Marker rules were simplified so they work for all three cables: a marker shows once the nearest stripped layer outside it pulls back, and sits on the first stretch of its layer left uncovered.
- No more flash of the flat drawing: with JS on it stays hidden while the 3D loads (space reserved at the same 1 : 0.62 shape, so nothing jumps); it only comes back if the 3D fails (.no-3d). Also fixed the wide canvas stretching the cards grid column (minmax(0, 1fr)).
- Wide screens: each cable sections intro (copper, coax, fiber) now pins beside its cut-away at the same height, so the text stays next to the diagram while it strips. Phones keep normal scrolling (intro is above the picture there).
- Hero loads sooner: Three.js is modulepreloaded in <head> so it downloads alongside the page, and hero-3d.js builds straight away instead of waiting for the window load event (which waited on fonts). Fade-in 0.8s -> 0.5s. Measured setup after download: ~70 ms untangle, ~50 ms environment, ~60 ms geometry, ~230 ms first draw (shader compile). Tried compileAsync: it kept the page responsive but showed the cables later overall, so it was dropped.
- Fixed the cut-away markers flickering: classList.toggle(below, undefined) flips the class instead of removing it, so every marker jumped above/below the cable each frame. The flag is now a real boolean.
- Removed the flat SVG hero drawing (white cable, fanned pairs, fiber, dusk sky) entirely: it flashed before the 3D loaded. The dark studio backdrop shows until the 3D cables fade in; without WebGL the hero is just the backdrop and text.
- Hero arrival: each cable (tube + plug, now in its own group) pops up from below the screen one at a time, 0.22 s apart, with a small overshoot; the zip tie snaps on last (~1.5 s total). Reduced motion: the bundle is just there. Rising cables briefly sweep past each other during the rise; settled positions are unchanged.
- Arrival calmed down (it read as gimmicky): no overshoot, ease-out-quart glide of 1.8 s per cable, 0.4 s apart; the zip tie grows in gently at the end (~3.6 s total).
- Arrival reworked again (rising cables clipped through each other): each cable now grows along its own path from just below the screen edge (TubeGeometry drawRange), its plug riding the tip and turning to its final angle at the end, 0.35 s apart, 2.4 s each; tie grows in last. Nothing moves through anything, so no clipping.
- Growing plugs no longer snap at bends: they aim along the average direction of the last stretch of cable, keep their top towards the viewer (lookAt with a fixed up, so no spinning on their own axis), and turn towards that a little each frame. Measured: max ~5 deg per frame, down from 16.
- Plugs now lead instead of lagging: they point at a spot slightly ahead on the path (k+0.03), with only light smoothing (rate 25). Measured: plug is on average 13 deg off the path just ahead vs 22 deg off the path just behind, so it leads. Final plug angle now uses the same top-towards-viewer roll, so it never rolls over at the end.
- Growth pace evened out: ease-in-out (sine) instead of ease-out-cubic, so the tips top speed is ~1.6x average instead of ~3x at the very start. Plug roll now comes from the tubes own Frenet frames (path.computeFrenetFrames) instead of a fixed "towards the viewer" up, which flipped whenever a cable pointed at the camera. Measured max plug turn per frame: ~11 deg (was 45).
- Cable kinks fixed at the source: untangle() held a 1.8-unit stretch straight at the tie, and the cable bent sharply where that ended (corners up to 47-67 deg per segment, which made the growing plug jerk). Now only the band-width stretch (+/-0.3) is held, so cables curve out of the tie gradually: max ~15-18 deg, min gap between cables still 0.044.
- Zip tie: ridged black nylon. A 32px canvas gradient (one ratchet tooth) repeated as a bump map on band (140) and tail (24); MeshPhysicalMaterial, near-black (#040405) because the orange knot glow sits on it and turned a lighter black brown.
- Zigzags where the cables crowd together: separating cables nudges single points, leaving small back-and-forth kinks the neighbour-average smoothing misses. The final CatmullRom now runs through every third untangled point (plus the last), so it glides past them. Measured: zigzags (turn direction flipping between neighbouring segments) 9 -> 0; cables still clear each other (min gap 0.016).
- Detailed plugs, matched to reference photos. Shared helpers: roundedBox (bevelled ExtrudeGeometry, moulded-plastic edges) and turned (LatheGeometry along Z, for round machined parts). RJ-45: rounded clear body, jacket stub entering the back, strain-relief wedge, 8 gold blades reaching down into the wires between 9 ribs, latch hinged at the front with a grip. F-connector: one turned steel profile (sleeve, collar, hollow nose), ridged crimp sleeve, diamond-knurled nut (canvas bump map), white dielectric inside, copper centre wire (copper, not gold: on an F-connector the pin is the cables own conductor). LC: ribbed tapered boot, crimp ring, rounded housing, latch lever with thumb ridges, metal collar, domed ceramic ferrule with the glass end.
- Lumpy bends (the printed white cable arching over the top of the tie): bend sharpness rose and fell several times over one arch. Fixes in untangle(): pushes spread over 7 neighbouring points as a bulge (not one point), smoothing looks two points either side and runs 60 rounds (was one point, 30), and the ties hold fades out from the band edge (+/-0.15) over 0.6 instead of stopping at a hard line. Curve goes back through every point (the every-third shortcut caused lumps at its own spacing). Measured: zigzags 0 on all 5 cables; bend wobble per cable 31/24.5/23.9/40/13.6 -> 23.7/11.8/13.8/22.8/12; min gap between cables 0.037 -> 0.046.
- Hero on phones: the bundle is sized and placed from the page itself (headline top to paragraph top, all plug tips inside the sides with a 14% margin), never below 70% of the width fit so short phones (360x640) still get a real bundle; its lowest plugs then sit behind the fade. Headline sits above the 3D on phones (z-index 3, dark halo) so plugs tuck behind the letters; the bottom fade is taller and darker on phones. Desktop unchanged.

## Feedback round: landing page, cards, content fixes
- Renamed The Cable Run to The Cable Field Guide (close to the assignment name, not the same). Headline "Cables, explained." The hero paragraph now says what the site covers; the old "1s and 0s" paragraph moved to the Bits section.
- Hero buttons: one "Get started" button; the pause switch stays (people sensitive to motion need it) but is a small 44px icon labelled "Pause animations". Hero facts: the hover underline broke across the two-line labels, so the ring fills on hover instead.
- Removed the big outlined length marks (004 m, 012 m...): they looked important but were decoration.
- OSI layers use <details name="osi">: the browser closes the open layer when another opens, no JavaScript. The + on these and the quiz is drawn with two CSS gradient bars (a text "+" sits low in the font), and the open state shrinks the upright bar to a minus. Hover fills the ring and lightens the row; with motion allowed the + turns a quarter.
- Bits: the voltage line replays every 8 s (draw 2 s, hold about 4 s, fade, pause) instead of drawing once.
- Cut-aways: while the picture is pinned, a caption under the cable shows one key item at a time, outermost first (Cat 6: jacket, pairs, spline, copper), stepping with the scroll; its marker grows. The full key stays for screen readers. Reduced motion or no 3D: the full key shows as before.
- Cat table grouped into three eras (older, today, specialist), each with its own colour bar down the left; top speed in bold; lighter column headings. Added "What is the IEEE / 802 / TIA" before the 802.3 table.
- T568B: each changed pin now says what T568A has there, instead of "swapped" four times; the note explains which pair sits where in each.
- "Wire it from memory" game (script.js): pick A or B, choose a wire for each pin from a drop-down, check, show answer or start over. The diagrams blur and become inert while playing. Hidden without JavaScript.
- Noise ladder: the fiber bar was a light fill under light text; now dark green (about 8:1 with the text), coax teal.
- Plus/minus lists: green + for strengths, red - for weaknesses (fiber cons, "why not Wi-Fi for everything").
- Wi-Fi: two diagrams drawn in SVG (devices taking turns on one channel; how far each band reaches past a wall). Pinterest images only if they are confirmed free to reuse.
- MAC address sized to its card with container units (8.6cqi) so it never runs off. "Other Layer 1 equipment": 2 by 2, or 4 in a row on wide screens, never 3 and 1.
- Phone menu (under 760px, with JavaScript): the header shows the name and a Menu button; the menu is a native <dialog> opened with showModal(), so the browser keeps focus inside, closes it on Esc, hides the page behind and returns focus to the button. Stacked big section names in page order hang off a copper line; a dot marks the current section (the same aria-current the header pills use). Only "The basics" and "Twisted pair" fold out (<details>, with a count), since only they have real sub-parts. Quiz is its own filled button, Sources beside it. Text size follows the screen height (5.2svh) so it fits short phones. Without JavaScript the scrolling row of links stays.
- Menu links scroll in script.js: closing the dialog moves focus back to the Menu button, which cancelled the link's smooth scroll. The section then takes focus. A one-time scrollend check lines the section up again if a 3D picture loaded on the way; the cut-away tracks also reserve their scrolling room in CSS (62cqi + 90vh) so the page grows less.
- Cut-away caption: the number is only on the cable's marker now (the current one grows), not repeated in the caption; a bar in the part's colour ties them together. Every part is stacked in one grid cell, so the caption is as tall as the longest part and never jumps. All 14 key items rewritten with more depth (what it is, why it is built that way, a real-world detail); the full key keeps the same text for screen readers and reduced motion.
- Tables on phones (under 700px): no sideways scrolling. Each row becomes a block: its name on top, then each value with its column name beside it. The column names come from a data-label on every cell (added to the HTML, so it works without JavaScript); the real column headings are hidden visually but stay for screen readers. The Cat table's era colour runs down each whole block. Wide screens keep the normal table.
- Cut-away numbering, second pass: the number moved back to the caption (a ring in the part's colour beside its name), because a caption with no number was confusing. While the caption is on, the markers on the cable drop their numbers and become plain coloured rings; the current one fills in and grows. With reduced motion the full key shows, so the markers keep their numbers to match it.

## UX audit fixes (2026-12-17)
- Hero fact "3 ways to carry a bit" now goes to #signals (it went to the OSI stack).
- One name per section across header, phone menu and footer: OSI stack, Bits, Signals, Speed, Twisted pair, Categories, RJ-45 wiring, Noise, Coax, Fiber, Wireless, Network cards. The menu group is "Copper cable" (a group, not a section). Footer gained its missing Bits link.
- Wiring game on phones: the drop-downs were 98px wide and cut "Choose a wire" to "Choos". The swatch column is dropped under 600px; the chosen wire's colour shows as a bar on the drop-down (--wire now set on the row). Drop-downs are 164px.
- Diagram labels on phones: the SVGs shrink to about half size, so labels rendered 6.8-8.2px tall. Under 480px they are set about twice as large (fig and modes labels 22, small 20); the airtime lanes start further right to make room, and the multimode label is shorter. Now 10.5-11.3px tall, all inside their drawings.
- OSI layers on phones: the examples sit under the layer name instead of a narrow right-hand column (3 lines down to 1-2).
- Cat table "Older" heading: #e0b383, 7.76:1 (was 6.97:1). "Strength fibres" -> "fibers" to match the other 55 uses.
- Tab icon (icon.svg, the header's twisted pair on a dark tile) and Open Graph title/description/url. No og:image yet: needs a real screenshot of the site.
- **Dec 17:** Reflection replaced with Cruz's own text (word for word; only added full stops after four headings). Takeaway sits in the side panel.

## Quiz as a mini game (2026-12-17)
- Cruz asked for a more visual, game-like quiz. With JavaScript it is now one question at a time with four A-D answer tiles. Each answer drops a bit on an 8-bit "line" (1 = right in green, 0 = wrong in red); the end screen shows the score as a byte (e.g. 01111111), a verdict, Play again, and See all answers.
- After each answer: the right tile gets a tick, a wrong pick a cross, the card's own explanation appears, plus a link back to the section to re-read. Focus moves to Next, then to the next question, so it works by keyboard and screen reader (feedback is role=status).
- The questions and explanations still live in the #quiz-list cards; script.js only adds the choices (QUIZ array, same order). Without JavaScript the cards are the quiz, as before.

## Wiring game made visual (2026-12-17)
- Cruz asked for the T568 memory game to be more visual and game-like. The eight drop-downs are gone: the game now draws an RJ-45 plug (clear body, 8 slots with gold contacts, grey jacket below) and a shuffled tray of the 8 wires (striped ones drawn striped).
- Tap the wires in order, pin 1 to 8; each slides into the next empty slot (the next slot has an orange outline). Tapping in order, rather than dragging into slots, keeps every target 48px tall on phones; eight slots side by side would be ~34px wide, under the 44px rule.
- When the 8th wire goes in, the cable is "tested": each contact lights green or red one after another, like a cable tester, and the status line names the wrong pins. A timer runs from the first wire; the best time per standard is kept in localStorage. Take out last wire / Show the answer / Start over. Changing standard starts a new round.
- **Dec 18:** Wiring game is draggable (pointer events: mouse, touch, pen). Drag a wire onto any pin; drag a placed wire to another pin to swap, or off the plug to take it out. A drag starts after 6px of movement, so tapping still fills the next empty pin (keyboard and single-tap alternative, WCAG 2.5.7). Wires and filled pins use touch-action: none so a finger drags instead of scrolling.
- **Dec 18:** Cut-away markers fixed (Cruz: fiber cladding marker missing, Cat 6 spline marker hidden behind 3, numbers wanted on all markers, orange marker always showing).
  - Stripping now runs on the caption's schedule: each layer pulls back just before the step that moves inside it, so the part the caption names is always uncovered (the fiber's coating used to come off after the cladding caption, so its marker stayed at opacity 0).
  - A marker appears only once you reach its part (the copper-ends marker, orange, used to show from the start because the ends stick out past the cut).
  - Every marker shows its number again; the current one grows and glows in its colour instead of filling solid.
  - Markers on the same side closer than a ring's width are separated: the right one is lifted onto a longer line (--lift).
- **Dec 21:** Added "All four, side by side" (#compare, before Scenarios): twisted pair, coax, fiber and wireless on top speed, max distance, cost, noise resistance and best use (goal 3). Figures match the sections above (Cat 6a 10 Gbps / Cat 8 30 m, DOCSIS 3.1 ~10 Gbps, Wi-Fi 6 9.6 / Wi-Fi 7 ~46 Gbps). Linked from the phone menu and footer as "Compare".
- **Dec 21:** Footer says "Made by Cruz for Mr. Hardman's Networking Essentials class." (first name only).
- **Dec 21:** Cruz picked Syne (Google Fonts, the wide heavy face from his reference image) for h1/h2, the header name and the footer title, weight 800, -0.03em. Body text stays Archivo. On phones the header name is 15px so it still fits beside Menu.
- **Dec 21:** Footer restyled after a reference Cruz liked: the dark card gets an orange glow from the bottom-right corner; links sit in four labelled groups (The basics, Copper cable, Glass and air, Putting it together) instead of one row of 17 pills (also answers the audit's flat-footer note); project details on the right; a huge "Cables" in Syne across the bottom, sized in cqi, whose sharp copy fades out as a blurred copy fades in (aria-hidden, decoration only).
- **Dec 21:** Cruz: footer should be one whole band, not a card. It now runs edge to edge (no radius, border, side margin or cable gutter), flush with the bottom of the page; contents still line up with the 1280px column. It sits above the signal dot so the cable visibly ends at the footer.
- **Dec 22:** The text-link highlight (the tint that sweeps in under a link on hover) now only applies to links without a class. It was also drawing a grey box under the hero facts and the footer links, which have their own hover.
