# Vesperfall browser project

The playable game lives under work/v3. Older HTML files and V1/V2 code remain available. The user has paused Android packaging. Leave the existing APK unchanged. All new work targets a single HTML file, including touch controls for a OnePlus 10T, and a source archive. There is no public deployment. The current v3 local save key is also used for the next browser version.

## Local workflow

Use the project root as the working directory for these examples.

```powershell
Set-Location work/v3
node testing/sim.mjs testing/regression.js
node testing/sim.mjs testing/motion-audit.js
node testing/sim.mjs testing/cloth.js
node build.mjs --test
node testing/touch.mjs
node build.mjs
node package-source.mjs
node testing/release.mjs
```

The production build writes ../../outputs/Vesperfall-III.html. The source command uses Node's zlib, copies the field guide and excludes unrelated files. Use a single local browser process at a time for tests on this machine. Chrome uses SwiftShader during our automated checks, which can be slow. To inspect any gameplay camera, use the commands below. These write to shots without touching the released HTML.

```powershell
node build.mjs --test testing/watch.js testing/lab.html
node testing/look.mjs alpine_91 leaf_43 swordview_29 felling_4 hauling_20 building_17.5 cooking_5 eating_4
```

## Reference and progress

The first reference clip showed an alpine castle ride, sword, amber forest and strong layered mist. The second clip, yorsh2002-20261111-0001.mp4, is a continuous 30-second side tracking shot with a caped walker, dark teal tree crowns, a bright salmon-gold horizon, flower meadows and orange, mint and yellow butterflies. Use original geometry and art. No user recordings go in the build.

The latest browser build adds Mothlight Wood, cobbled streets, gardens, handoff animation, a 28-bone rig, detailed furnished interiors, and a ninth Village life camera called Supper. The new characters are Sera and Bram. 32 deterministic checks, the pose audit, riding, terrain, log support and inn service checks passed before the latest changes to the cloth. Use testing/mount.js, testing/spade.js, testing/cloth.js, testing/logs.js and testing/supper.js with testing/sim.mjs for the additional cases. The earlier mobile controls passed before the additional riding and digging controls were added. The current browser game has an articulated horse in third person. The eye button toggles views. C repeats the same action on a keyboard. Keep the new clip separate from the old release. The preview turns off the HUD and accelerates the Lodge sequence. It is captured locally using the same real-time renderer and original sound.

If a recording stops, check dist/preview-report.log and the completed frames under captures first. The current capture uses the fixed build dist/wood.html at 896×504, 24 fps, Balanced. The current cache directory is captures/896x504x24-balanced-wood-738e866f. The clip was started from the earlier 3.2 build, before horse riding in third person and the subsequent small adjustments to forest light and cloth. It shows the actual game scenes. Once started it can be resumed from the same build without regenerating the page.

```powershell
$env:BACKGROUND_RENDER='1'
$env:W='896'
$env:H='504'
$env:FPS='24'
$env:QUALITY='balanced'
node testing/reel.mjs --wood
```

Before sharing a final build, rerun the tests and offline production check, and verify the complete MP4. The Android package remains on hold.

## December 23 progress

The release in outputs/Vesperfall-III.html at 07:16 UTC contains the more detailed pines, a raised saddle surface for downhill slopes, a fully articulated hand for spells, the wind spell and Bloom. The zip matches the game. tests/arts is invoked as node testing/sim.mjs testing/arts.js. The six checks cover unlocks, interrupted casts, timing and a wall, NPC memory, Blooming terrain, 244 hand poses, and felling with a gust. The cloth check passed 1008 frames with the sloped saddle surface. Inspect ridecam_0_m9 in testing/watch.js. Run the latest full simulation set and touch/release suites before delivery. One short headless Chrome instance at a time can coexist with testing/reel.mjs, with BACKGROUND_RENDER=1 in each process. The reel must finish and be verified separately. Never regenerate dist/wood.html during that capture. Player gift and power settings should stay compatible with version 3 browser saves.

## December 25 progress (3.3, Claude)

The project now lives in E:/MY GAME under git. The Codex folder is an untouched older copy. reference/ holds the two clips and stays out of git and out of builds.

- Set ANGLE=d3d11 for look, touch, release and speed runs. It uses the real GPU and takes about half the time of SwiftShader. Keep to one browser at a time.
- Run simulation suites side by side, up to four at once, with xargs -P.
- Pixel art: Renderer.ink. It draws a 288-line canvas (432 in portrait), scales it with CSS, and quantises in finishFS. In watch.js scene names add _ink, and _moon for night.
- sunRays() feeds the god rays in finishFS. The sun direction is also the moon at night.
- deep.js holds the pier, gate and torch tables shared by drawing, collision, paving and baked light.
- Fixed: the first HUD tap after a quick look drag was lost on touch screens (input.js).

## Stage 1: speed and feel (3.4)

- render.js compiles three levels of the main shader (plain, FLORA, FLORA+FX). meshLevel() picks one per mesh from its material kinds. A new material must be added to floraKinds or plainKinds, or it uses the full shader.
- renderStatic() draws static geometry from the nearest outwards. Leaf holes are discarded before lighting. God rays run at 1/7 resolution.
- Renderer.lazy refreshes the shadow map every second frame. Game.adaptive sets it below 42 fps.
- combat.js owns block, parry, dodge, camera shake and landing. World.halt is the hit pause and only Game.advance reads it, so simulation tests are unaffected.
- testing/profile.mjs times frames in three places, testing/ablate.mjs drops one category at a time, testing/geometry.js counts vertices. Run timing tools alone. Results vary by about 15% on this PC.

## Characters (3.5)

- sculpt.js: distance fields, the rest pose, two-bone weights packed into one float (a + 32 b + 1024 w), and wrap()/tube(), which turn fields into regular nets. body.js: looks, faces, hair and outfits. Add a person by adding an entry to looks.
- Vertices are stored in rest-pose space. Always draw a body with skinFor(actor, bones, build).
- buildBody(role, 0|1|2, cut): distance and shadows, street, conversation. Models are prepared on the title screen. bodyAt() never builds level 2 during play. A severed joint uses the cut variant.
- Check faces with: node testing/look.mjs cast_0 cast_1 face_iva (built from testing/watch.js).
- HD 3000 driver bug: transforming a vertex twice inside a branch of the batched full shader stretched butterflies across the screen. Keep the wing beat ahead of the single transform.

## Stage 2: living world (3.6)

- days.js: clock (s.clock, 0 to 24), weather and rain. Set time with setHour(). Time stops in Village life and in tests that step with watching=true.
- routine.js: bedtimes, evening fire, storm shelter, and news(). Sleeping people keep their record in s.actors and leave w.folk, so look people up in s.actors.
- citizens(): add people at the end of the list. Older saves gain them on load. watchman(a) covers guards and soldiers.
- render.js: farMap is a wide shadow map, redrawn after 9 m of walking or when the light turns. It fixed shade that followed the player. Check with testing/shadows.mjs.
- testing/life.mjs runs the four long simulations side by side. In look.mjs scene names add _storm, _rain, _fog, _noon, _dusk or _dawn.

## Stage 3, part 1: the coast (3.7)

- layout.js holds the shoreline, East road, docks, bridges and Saltmere's buildings. Water level is SEA. harbor.js builds the port, boats, lighthouse, gulls and the sea mesh, which stores depth per vertex for colour and foam (material 30).
- Near the shore the renderer turns the painted sky with uTurn, so the sun stands over the water.
- Rounds of work are in posts (citizens.js). Beds and evening fires per village are in routine.js. Only people whose home is in Bellwick eat at its table.
- Villagers cannot step off a dock (space.js). testing/port.js covers road, pier, swimming, lighthouse and a full day.
- To add a village: list its buildings in layout.js, add its people, posts, beds and fire, then give it trips and map entries in pages.js.

## Far view (3.8)

- far.js draws land to 250 m, trees to 205 m and grass to 46 m in blocks, from the same scatterTree() and baseH() positions as the detailed world. Two tree levels, split at 95 m. testing/ride.mjs measures stutter at a gallop.
- Never cut an object off by distance without something standing in for it. Fog in render.js is tuned so 100 m is about two thirds clear.
- testing/floating.js splits every fixed model into connected parts and fails if one touches neither ground, dock nor sea. Run it after placing anything. Place props with the real ground height, never a fixed y.

## Movement (3.9)

- combat.js holds roll, slide, climb and the drawn weapon. World.move() runs stepMotion() first. p.armed, p.drawing, p.slide and p.climb are cleared by warp() except p.armed.
- pose() reads slide, roll (0 to 1 through the turn), climb, plant, rush, vy and drawn. In watch.js: slide_0.1, roll_0.3, leap_0.12, climbing_0.5, drawing_0.2, hipped_0.6.
- testing/moves.js covers all of it.

## People from an artist's models (4.0)

- art/people.bin and art/people.webp come from Quaternius' Universal Base Characters (CC0). Rebuild the data with: node convert-people.mjs "E:/MY GAME/assets-source/quaternius-base/src". The licence is in art/PEOPLE-LICENSE.txt and goes into the source archive.
- artist.js fits a male or female body to restPose(build), then turns it into a soft distance grid. figure(s) in body.js reads that grid, so every garment wraps the real body. Skin, eyes, brows and hair are drawn with material 31 from the atlas, tinted per person.
- looks[role].bulk changes how heavy a person is, locks picks a hair model (parted, buzz, buzzF, long, buns).
- Shoulder garments use fromChest() rays with opening(), so they stop at the neck.
- Do not pack 24 bits into one attribute: the HD 3000 cannot unpack it.

## Houses and faces (4.1)

- houses.js holds the architecture: jettied() for inns, cruck() for the thatched cottage, gothic() for the college. buildings.js cabin() makes only the plain shell and door opening. Do not confuse it with timber.js, which is tree felling.
- rooms[type].U is the height of an upper storey. Chimneys, smoke and roofs add it.
- rooms.js lining() covers the inner walls so they take the light of the hearth. From inside a room its own building is drawn with the far mesh.
- artist.js countenance(s) shapes each face from looks[role].seed, jaw and nose. Override any value with looks[role].face={chin,wide,eyes,smile,...}.
- body.js tunic() uses the same five cloth rings as skirts.

## Physics, fire and hands (4.2)

- physics.js: rigid bodies. Each has points (small spheres that feel the world) and boxes (what others feel). Heavy furniture at rest is also an aabb in town.boxes with .body set, so paths and walls work as before.
- things.js: the catalogue (kinds), breaking, damage, saving (s.things keeps only what was moved or destroyed) and drawing. To add an object: write its model, add a kind, and call drop(m,'kind:args',p) in the room or building code. gather() in sink.js collects these calls while a building is modelled.
- grasp.js: aiming by ray, carrying, throwing, dragging, telekinesis.
- flames.js: fire on 1 m grass cells, on things and on people. Materials blaze:32 and smoke:33 are cut from noise in the shader. fireLight() picks the light for uFire and uHeat.
- hands.js: first-person hands from the artist's model with 15 finger joints. Add a pose to POSE.
- impact.js: ragdolls sleep only after they stop. shove, pull and fire wake them.
- Never call convert() inside an if in the vertex shader. Old drivers corrupt it.
- Tests: testing/things.js (add a word to run one part), testing/blaze.mjs (frame cost), look.mjs act_burn_4, act_force_0.5, act_grasp_1, act_aim, act_flop_4, act_hand_<tool>.

## Country, water, animals and decay (4.3)

- places.js shapes the land outside the villages (shapeLand), lists homes, water levels and currents (waterAt), paths (ways) and names. Check it first when something should not grow or stand somewhere.
- water.js: river, lake and stream meshes (material fresh:34, colour = current), the ripple field (wave equation, sampled as a texture) and splashes.
- homes.js: rooms entries with a fill() for furniture, plus outsides. goods.js: household things. doors.js: hinged doors, room.door.
- critters.js sculpts quadrupeds from species{}; birds.js the rest; fauna.js dens, behaviour, hunting, carcasses. Add a species there and put it in a biome table in life{}.
- decay.js: hours since death decide rotOf (flesh dissolved in the actor shader, uRot) and growOf (plants). skeleton() and bonesOf() use the living rig.
- fracture.js cuts any model into true pieces. Kinds named frag:<whole>~<n> are made from it.
- flora.js: tree kinds 4 to 8, shrubs on a 3.4 m grid, wildflower species in patches.
- testing/wilds.js has one short run for each of these. look.mjs spot_<place>, spot_in-<house>_10_l, zoo_0..3, act_rot_<hours>, act_wreck_2.

## Breakable houses, the castle and swordplay (4.4)

- destroy.js: stuff{} says what a house is made of. carve() cuts the drawn model, breach() makes a hole, collapse() a ruin, rebuildStep() repairs. Saved in s.ruins. Wreckage is capped so a collapse cannot run a phone out of memory.
- castle.js: rooms.court with custom:1 builds its own shell. Light is baked into the vertex colours by bake(); lights lists it. Solid walls are in solids. gate and tallDoor make the double door. Keep the wall mesh under 65535 vertices.
- duel.js: moves, the chain, enemy guards (guardUntil, block, nerve), helmets (bare) and shields (shieldless). eyeSwing() holds first-person keys, bodyKeys the same moves from outside. Roles ending in _bare are the same body without a helmet.
- Physics: a sleeping thing is woken only by something that moves into it. Weight alone does not count, or piles never rest.
- Never call convert() in a branch: smoke did, and pulled candle flames off grouped candles.
- Tests: testing/duel.js, testing/wreck.js [axe|thrown|rain|ruins|cleanly]. look.mjs spot_court_10, spot_kitchen_10, act_duel-<move>[-out|-block]_<percent>, act_house-<id>[-fire|-ruin|-close|-in]_<seconds>.
- storm.js: the lightning spell (tool 7). arcs hold what is drawn for a third of a second. testing/storm.js, look.mjs act_storm_23.
- highland.js: Frosthold's houses (rooms alp0 to alp3, chalet()), yard, fire poles and snowfall. HIGH, HIGHFIRE, snowAt() and the path are in places.js. Snow on models is added in the vertex shader above y 28 where snowAt is set; the limits there must match snowAt.
- hrim.js: the boss. hrimMind() is a list of acts with times (sleep, roar, stalk, slam, aim, charge, stunned, bite). s.hrim is sworn or slain, s.fang marks the improved sword. testing/hrim.js, look.mjs act_hrim-<act>_<percent>.
- Burning trees: kindleTree and stepTrees in flames.js, at most seven at once, four trees deep. Embers under a burning tree carry a high gen so they cannot start the chain again. testing/treefire.js, look.mjs act_treeopen_9. testing/passes.mjs shows what each pass of a frame costs.

## Clothes, hands and hair (4.7)

- tailor.js: layer(fit,s,detail) is the artist's body, smoothed. garment(m,L,{keep,out,paint,hem,fine,under}) cuts a region of it: keep(p,limb) > 0 is inside and the edge is exact, out is the distance from the skin, fine splits the net for narrow bands, under drops cloth that nobody can see. All garments share vertices and weights, so they cannot cross as long as the outer one has the larger out. Prefer this to wrap() for anything worn on the torso or arms.
- Use height(p), turnAt(p), rise(p) and arm(J,p) to describe regions.
- Bodies have open hands. buildBody(role,detail,cut,hold) closes the right (1) or left (2) hand. pose() returns hold. convert-people.mjs stores both hand shapes.
- hairPaint() gives loose locks (curls, knot, longBeard, plait) the same shader as the sculpted hair. Its shine and strands are in render.js, found by atlas position.
- Budget: the low preset's ride scene is 20 triangles under its limit. Trim something before adding to the traveller or the people near the road.
- Look: bust_<id>_<degrees> and face_<id>_<degrees>, then python testing/sheet.py <name> <columns> <shots...> for a contact sheet.
- testing/things.js fire: burning trees feed grass fires, so the check waits until the fire ends (at most 200 s).

## Newhollow and glass (4.8)

- hollow.js: s.hollow.stage holds four numbers, 0 to 10. stepHollow() turns daylight hours into work, so sleeping counts. build() and aloft() are what the crew is seen doing. a.perch is height above the ground on the scaffold.
- newhomes.js: houses wood0 to wood3, raising() for unfinished ones (cut from the finished model below a height), hollowYard(done). Buildings.raise(i) swaps the model, walls and room of one plot. Plots are in places.js.
- glaze.js: glazed() collects panes while a house is modelled, punch() cuts the openings in the house and in its room, and the panes become mesh.glass, drawn in the transparent pass with material pane:35. clearTo(r) is how far one can see through; 0 keeps painted windows. A window only counts if its wall belongs to the room.
- From inside, a visible window means the outside must be drawn too.
- node testing/all.mjs runs every suite, bundled first, so files may be edited meanwhile. look.mjs hollow_<view>_<s0>_<s1>_<s2>_<s3>_<seconds>, pane_<house>_<f|b|l|r|in>_<distance>_<hour>; testing/wide.py makes a sheet.

## Families and the dead (4.9)

- kin.js: couples, parents, ages in game hours (BABY 30, GROWN 150), FOLK caps the living at 54. Born people are ordinary records in s.actors with born, parents, bedOf, skills and later trade. present() decides who is in w.folk: use it whenever that list is rebuilt. a.size scales the pose.
- posts and the building crew are looked up by a.trade||a.id. hasTrade() and tradeName() are in citizens.js.
- mortal.js: sees() is the only way to learn of a body, besides being told by someone who knows (b.knows). stepMortal() pairs a body with a finder. duty() walks everyone through check, fetch, wrap, lift, carry, dig, wait, gather, lay, speak and fill. s.burials holds the ones under way, s.graves the finished ones. settle() rebuilds fences, grave labels and the cleared grass.
- a.wrapped means the ragdoll is replaced by the shroud; a.buried takes the record out of the world for good.
- Children cannot be damaged: World.damage() returns early.
- look.mjs mort_<phase>_<seconds>, kids_row, kids_close. testing/mortal.js, testing/kin.js.

## The Glass School (5.0)

- places.js: SCHOOL, PRACTICE (yard), POND, RING (stones), ISLE, and iceAt(). The crag is levelled last, after the farm.
- school.js: the building (type school, custom room like the court, with real windows), yard, stones, isle, and drawSchool() for ice, the Glass, shards, lessons and wards. castle.js exports wall, pillar, rib and banner.
- lessons.js: s.school.step runs new, fire, hands, frost, shards, ritual, duel, choice, done. stepSchool() checks the lessons, wakes the stones and guards the duel. paleMind() is the boss, throughWard() what his ward lets through. Summoned people carry summoned and are removed with clear().
- talk.js: dialogue. equipment.js: costOf(s,i) and strength(s,kind) replace the raw focus cost; use them for every spell.
- Frozen water is a deck: Terrain.deck() asks iceAt() first.
- When a room is added at run time, land.roomList must be reset (Buildings.room does it).
- testing/school.js; look.mjs school_<far|road|front|yard|pond|hall|left|right|back|stones|isle|duel|ice>_<hour>.

## 5.1

- art/moves.bin: 40 clips from Quaternius' Universal Animation Library 1 and 2 (CC0, licence in art/MOVES-LICENSE.txt). Rebuild with: node convert-moves.mjs "E:/MY GAME/assets-source/quaternius-anim". One row = 59 numbers, see moves.js.
- moves.js bodyFor() picks and blends clips. pose() then puts its own reactions, held tools and ground contact on top. Work with tools (axe, hammer, ladle…) keeps the hand-made poses, because the tool must meet its target.
- cycle(speed) is the ground one stride covers. Every walker must advance a.stride by moved/cycle(speed), or the feet slide.
- Look at a move in eight steps: move_<role>_<walk|jog|sprint|idle|talk|kneel|practise|roll|slide|swim|land|air|strike0-2>_<side|front> in testing/watch.js.
- Fire has its own shader program (flameVS/flameFS in render.js). Do not move it into the shared shader: that made ordinary scenes 70% slower.

## 5.2

- nerith.js: the sea serpent. In w.beasts it is a normal beast whose position is the head, so all weapons work. nerithRig() hangs 26 neck bones, skull and jaw between b.head and the pool it stands in. s.nerith is undefined, 'sworn' or 'slain'; s.pearl is the reward. species.nerith is not enumerable, because the lists of species build land animals.
- Pictures: nerith_<sway|strike|held|sweep|spit|dying>_<0-9>_<me|wide>. Tests: testing/nerith.js.
- testing/touch.mjs needs the normal test page: run node build.mjs --test (without arguments) after taking pictures.

## 5.3

- critters.js footAt(c,run) and pace(run): one foot's path and the ground covered by a cycle. fauna.js advances b.stride with the same pace(), so feet stay planted. Hopping species keep their own movement. View: zoo_<row><column>_<gait|race>.

## 5.3.1

- blaze(r,p,wide,high,seed,hung,full): seed and full (the grown width) must not change while a flame burns. They go to the flame shader in the length of the third matrix column. Never derive a flame's clock or seed from its size or position: both leap when the flame grows or moves.
- Burning trees have TONGUES flames at fixed places which grow one after another. Hung flames take their depth from their near side, so branches do not slice them.
- testing/steady.mjs measures frame-to-frame flicker while a tree catches. It should never rise above the value of a settled fire.

## 5.4: the broom

- broom.js holds everything: callBroom and leaveBroom, fly() (called by World.move instead of walking), rollBroom, the model, the trail and broomCamera. State is in p.broom and never survives a load or a warp.
- fly() steers springs, never positions. The view (p.yaw, p.pitch) leads, the broom (b.yaw, b.pitch) follows, the camera has springs of its own. Keep it that way: any direct assignment shows as a jolt.
- Fields listed in kept[] are stored twice. The renderer draws between the two with w.lead (0 to 1, set in Game.render). Add a field there if the camera or the body uses it.
- bounds() is what a flyer can hit: ground, water, box tops and roofAt(), since roofs have no collision of their own. New kinds of house with a flat or tall roof need a look there.
- skyborne (aloft in broom.js): creatures on the ground cannot reach the rider above 2.3 m. Bolts can.
- Renderer: ribbon(points,kind) draws bands that turn to the eye (0 violet wake, 1 air streak, 2 foam), rebuilt each frame. r.roll tilts the horizon, r.rush streaks the edges of the picture in finishFS.
- Tests: testing/broom.js (basic, houses, tour, smooth; BROOMTRACE=1 lists camera jolts), testing/flight.mjs and testing/flightprofile.mjs for speed. Pictures: fly_<mount|hover|cruise|race|bank|climb|over|water|river|roll|off>_<seconds>[_side|_front|__night], python testing/tile.py for whole frames.

## 5.5: pixel style and spell wheel

- pixelFS in render.js is the whole pixel style; finishFS is only for the painted one. The scene is drawn at fine times the canvas (2, light 1.5, low 1), then each pixel weighs four corners by how calm they are. pages[] holds the last two pictures: a pixel changes only when its new colour is .64 of a step away, which stops sparkle. A larger number leaves ghosts of the last picture.
- resize() picks a whole number of screen pixels per art pixel and sets the canvas size in css. The canvas may stick out a few pixels past the window.
- wheel.js: the ring is built from armory, so a tenth spell only needs an entry in hues. testing/wheel.mjs checks tap, slide, portrait and desktop.
- testing/shimmer.mjs <page...> measures flicker while the view turns; testing/pixelsheet.py enlarges pictures without smoothing.

## 5.6: the view from the sky, explosions

- canopy.js, album.js: distant trees are cards (mesh.cards) with pictures of the near trees. Renderer.photograph() takes them once, 8 kinds, 2 seeds, 4 heights, into one texture; cardFS mixes the two nearest heights. r.sitters is set by view.js because render.js must not import the world (import loops only show in tests). A new tree kind goes into kindsShown; the album has 64 places and all are used, so GRID must grow first.
- far.js ground(): 3.4 m net, shade of the trees baked into the land, null beyond the shore. The afar tint in the main shader gives distant land the colour of the grass that is no longer drawn; it applies to greenish land above the water only.
- r.loft (0 to 1) is the height of the eye over the land. It thins the haze.
- peaks.js: one solid ring from 176 m outwards, outside the flight border (168). Never put scenery inside the country that is switched on and off by where the eye is: that was the flicker the user saw.
- blast.js: burstAt() is the picture, explode() the picture and everything it does. kind 0 fire, 1 frost, 2 lightning. w.jolt streaks the edges of the picture for a moment. The picture was redone in 5.8.
- Pictures: sky_<x>_<z>_<height>_<yaw>[_hour], boom_<fire|frost|storm|small>_<ms>[_night]. Test: testing/blast.js.

## 5.7

- First person on the broom: b.mode 2, and b.eyes (0 to 1) moves the camera into the head. broomCamera asks pose() where the head is, so any change to the riding pose also moves the view. With eyes the shaft and grip are held higher than from outside; the head and mantle are folded away (subject.broom.hide). p.broomView remembers the choice. Pictures: fly_<phase>_<seconds>_eyes. Test: testing/broom.js eyes.

## 5.8: explosions from clouds

- The user rejected a single ray-marched ball. The model is Just Cause 3: hot core, many separate cauliflower clouds, burning lumps with trails, later bursts, long black smoke.
- blast.js cloud(): one cloud is a formula of its age (place, drag, rise, r0 to r1, heat minus cool times age, wear from hold onwards). billow() is one burst, b.later holds the bursts still to come, stepBlasts() sets them off. Nothing is saved.
- render.js lumps() makes eight reliefs once: balls on balls on balls, bent and roughened by noise. Red and green are slopes, blue is height over the surroundings. puffFS puts fire in the cracks and lets smoke tear at the thin places. Kinds: 0 fire, 1 frost, 2 lightning, 4 dust, 9 pure light. Everything goes into one draw call, sorted from the back.
- w.glare warms and darkens the picture for a moment; w.heavy (set when the frame rate falls) thins the clouds. testing/blastcost.mjs measures the price.

## 5.9

- magic.js: spells that live while the button is held. Game sets w.pressed on a press and input.cast while it is down; stepCast() decides between tap and hold (TAP) and keeps w.cast (never saved). pour() is one step of a stream: many small clouds for fire, ropes of ribbons for lightning; its harm comes every .12 s, for innocents every .6 s, or the law would explode. drawBall() draws the ball in the hand and in flight alike. In first person the effects start at palmOf(), below the left hand; from outside at the body's hand (w.castHand).
- Keep the pure light (puff kind 9) weak near the eye. The first version burnt out every shape.
- ribbon kinds 7 to 11: lightning core and halo, curse core and halo, flame. puff kind 5 is flame without smoke. Bands are now drawn with premultiplied colour, so halos can add.
- Pixel styles: pixelFS compiles twice, with RETRO for the classic one (r.retro). The patches are only gathered close by; beyond 19 m the pixel shows what lies behind its middle, sharpened.
- Sky: three layers in ../art (sky-gold, sky-storm, range, all webp), made with GPT Astra 6.3 through Codex and prepared by convert-sky.py. The old single picture is art/sky.png, no longer used. lightWay() in days.js moves the sun and the moon by the hour. Nothing in the sky may depend on where the player is: that was why the mountains seemed to turn.
- Pictures: cast_<fire|storm|ball|throw|curse>_<seconds>[_out][_night], sky_..._<hour>[_wet|_grey][_up], names with _retro. testing/skyfilm.mjs films the sky.

## 6.0: raising the dead

- raise.js. ways[] are the three kinds, s.raise the chosen one. aimDead() finds a corpse, carcass, shroud or grave; raisePerson() takes someone out of every list of the dead (graves, burials, knows, duty) before they live again. a.diedAt is set at every death, because burying clears a.fall.
- a.undead={kind,hours,rot,grow}: a servant or a restless one. The look comes from rot (the same shader that rots corpses) over skeleton(). undeadMind() replaces think(). person() is false for them, so they do not marry, work, mourn or get counted. When they fall again, fellAgain() gives the body its old age back.
- a.returned={at,hours,grave,byYou,told,met}: truly alive. wakeUp() is their own view, meet() that of each person who knew of the death or is family: joy, awe or fear, from closeness, burial, time, trust and nature (chance()). b.reunion runs the embrace; b.fearOf makes people flee from someone other than the player.
- Raised animals are beasts with undead and their own mind raisedBeast(). s.pack keeps the serving ones, recallPack() brings them along.
- For quests later: s.raised lists everybody ever raised {id,name,kind,hours,day}; events raised, woke and reunion.
- Wheel: Raise opens a second choice (.way). Pictures: raise_<thrall|restless|life|grave|wolf|hug>_<seconds>_<hours dead>[_side][_night]. Tests: testing/raise.js.
- The way out of a grave: w.risings[id].grave is set, DIG seconds long. depth() is how deep the feet are, along() how far down the plot; motion.js 'unearth' places hands and feet from a.sink; digging() throws the earth and makes the sounds; opening() tells mortal.js how far mound, hole and heaps have got. Pictures: raise_grave_<s>_<hours>_dig[_near][_true][_night].
- Held spells use tremble(), never shake(): shake() adds to what is left, so calling it every step runs to full strength. Test: testing/tremble.js.
- Forest haze is groveAir in render.js, shared by the main shader and the tree cards. Before 6.0 the cards ignored uGrove, so far trees stood green behind near ones drowned in orange. Any new shader for things in the vale must use it too. Pictures: spot_woodE_10, spot_woodNW_10, spot_woodNE_10. The user loves the strong orange light here: never weaken it.

## 6.1: quests about the raised, the view from above

- reckoning.js: Emmet, Una's father, lies in the yard 'lone' (YARDS, bare: no fence, never used for new burials). s.debt.step runs heard, tin, proof, paid; s.debt.how is life or thrall. A thrall on its errand has undead.seek. s.hunt is the dead man the watch wants put down, s.hunts how often that happened. returned.weary marks those who want to go back; a.eased those who were let go. layEmmet() runs on every load, so older saves get the grave.
- above.js: p.view 3. The stick is turned into the traveller's own terms (ownWay) before anything else sees it, and aimFor()/pick() point yaw and pitch at what is meant, so the rest of the game needs no special cases. p.above holds angle, tilt and distance. w.cursor is the mouse ray.
- render.js: with r.cut set, static models use cutter(): the same shaders with CUT, built when first needed. r.open is the room with its roof off, r.stand is subtracted from distances for haze and detail, r.pin centres the shadow map.
- Pictures: above_<x>_<z>_<yaw>_<turn>_<seconds>[_night][_ride][_close][_wide][_fire][_ink]. Tests: testing/above.js, testing/reckoning.js.

## 6.2: destruction in slabs, rebuilding, cheats

- shards.js cuts any model into cells (scattered points, nearest point wins). source(key,…) registers a building or yard in buildings.js; plan(key,ms) does the work, a few ms per frame when ms is given (stepBlazes prepares the next house within 30 m). Cell ids come from grid places, so saves survive small changes of a model. Parts smaller than .42 of a cell stay whole.
- destroy.js: s.ruins[zone+id]={lost:[cell ids],hurt,fallen,pile,…}. strikeWall is one blow, blowWalls a blast, breach a hole, collapse the end. settle() asks unsupported(): weight goes down for nothing and sideways at a price (reach), and a storey with less than a third of its walls gives way. Falling parts become bodies of kind slab:<key>~<cells>, which crack along their cells when they land (crackSlab) or are hit (smashSlab). standing() cuts the collision boxes by the same cells. tornMesh() gives near, far, room, glass and heap.
- Everything with a key can fall. Only the road bridges (id river) have none, because people could not cross any more. yards{} says which yard owns which loose blocks.
- physics.js: b.lite is wreckage. In flight it ignores other wreckage. Above 70 awake bodies everything becomes lite. Low wreckage never blocks the way.
- mending.js: a.mend is the building a neighbour works on; mendWork() fetches pieces, digs in the heap, cuts new timber or stone and restores cells from the ground up. Hours that nobody sees are counted by PACE cells an hour.
- cheats.js: s.cheats, one list of switches and one of deeds. Add a line there and a check where it matters.
- Pictures: wreck_<building>_<hit|blast|twice|thrice|fall|mend>_<seconds>[_side][_near][_far][_clean][_night]. Costs: testing/wreckcost.js, testing/tornspeed.js. Tests: testing/wreck.js, testing/cheats.js.

## 6.2: homes and upper floors

- routine.js own(a) is the house somebody belongs to. resting() runs first in think(): it keeps sleepers in bed and brings people down the stair. day() decides about bed, supper, evenings and bad weather at home.
- homelife.js: placesOf(w,room) reads beds, chairs, benches, shelves, the hearth and free floor from the furniture that really stands there, and adds mattresses. bedFor() shares out beds. a.abed (saved) is the bed somebody lies in; a.lie, a.indoors and a.back are never saved (secret() in routine.js). Sleepers stay in w.folk, so check a.abed where being awake matters.
- drawPerson lays a sleeper down as a whole (laid()). a.within is the room somebody is in; people behind closed doors are not drawn.
- upstairs.js: rooms with U have an upper floor. The land knows one floor, so the upper one is blocks (upperBoxes) and the stair a slope (climb, used in World.move). People use a.up={f,phase} and a.perch there.
- Orr and Vale have houses of their own at WEST (places.js).
- Pictures: home_<house>_<hour>_<seconds>[_up|_stairs|_top|_top_high]. Tests: testing/homelife.js.
- LONE in places.js: houses scattered over the country, each with its own level y. A new one needs a line there, a bed in routine.js and, for a new look, a clone of a room type (newhomes.js, the digit in woodNx picks the shape).
- silhouette(type) in buildings.js is the third, simplest model of a house, used beyond 84 m (60 m on Low). Run testing/budget.js after adding anything near the pass or Bellwick.

## 6.2: the castle hill and the distance

- valeAir() in render.js (shared through groveAir) is the one haze for everything beyond 44 to 86 m: land, trees, tree cards and the castle. Thick and blue in the valleys, thin on the heights. Anything new that is drawn far off must use it, or it turns ghostly beside its neighbours.
- Ground beyond 34 m is painted in the main fragment shader: grass, meadows, heather, cliff on steep slopes; roads are recognised by their colour and stay clear.
- The castle (uFog below .06) has its own painted light, day and night. ward() in buildings.js is the outer wall on its crags; it leaves out every place within 3.4 m of a path.
- Pictures: bash testing/castlepics.sh.

## 6.3: real materials, and the castle after the user's picture

- art/skins.webp and art/relief.webp hold 16 CC0 materials from Poly Haven (art-tools/fetch-textures.mjs, then python -I art-tools/pack-textures.py). Colour is relative to each material's mean, so a model's own colour decides the tone.
- masonry.js: SKIN lists them; face(), block(), turned() and beam() build textured shapes. A textured corner has kind = 100*(layer+1)+base and carries its place on the picture in the bone and shade slots. Shaders read kind modulo 100; anything that reads aInfo.y or .z must leave textured corners alone. Code that cuts models interpolates slot 10 only when kind is 100 or more.
- They need WebGL 2 (layers of textures). Phones have it. This PC's graphics chip does not: ANGLE=d3d11 shows plain colours. Use ANGLE=d3d11-warp for true pictures: bash testing/castlepics.sh castle_a castle_b … (a to g, _night, _dusk).
- stronghold.js is the castle's outside (the hall inside is still castle.js), crags.js the rock, the bridge (VIADUCT in places.js, a deck in Terrain) and the waterfall. cragLand() in places.js cuts gorge and crag. testing/castle.js walks all of it.
- testing/cloud.sh sends a snapshot to the private repo vesperfall-checks and starts pictures or suites there. On 2026-12-28 GitHub refused to start private jobs (billing); public repos are free. The user agreed that the repo is public only while jobs run; "cloud.sh run …" opens it, waits, fetches the results and hides it again.

## 6.4: Frosthold moved, the Lion Beck

- HIGH, LAIR, the four alp houses, their ways, people, yard and graveyard were moved by (-62, -26) and raised by 9 m. snowAt() is a circle round HIGH; the same circle is written into the vertex shader in render.js. World moves people and things of older saves once (s.high).
- beck and FALLS in places.js: three stretches of water and two falls, from beside the castle to the lake. beckAt() gives level and distance, cragLand() only ever cuts the bed, water.js beckMesh() draws the surface, cascade.js (own small shader, renderFalls) the falling water and mist, sound.js the roar.
- world.js: someone on top of rubble who makes no headway for half a second steps down through it (p.wade). testing/hole.js walks through 600 fresh holes on GitHub.
- testing/moved.js checks the move, an old save, the road up and the bed of the beck.
- Sound (6.4): nothing is synthesized any more. art-tools/sounds.json lists the takes for each cue, the beds and the music; fetch-sounds.py downloads them to assets-source/sounds and checks each page (CC0, not AI); pack-sounds.py cuts, levels and packs them into art/sounds.bin (Opus). sound.js plays them: takes vary, reach[] says how far a sound carries, bed() loops without a seam, music() streams one piece at a time. scene() and tread() decide what is heard where. node testing/heard.mjs checks in Chrome that every sound asked for exists and is heard. Credits: art/SOUNDS-LICENSE.txt.

## 6.5: rooms after the user's pictures

- banquet.js is the first: the dining hall in the castle's west wing, between the kitchen (z above 3.5) and the guardroom with Wren's cell (z below -5.75). Furniture kinds feast, form, seat, goblet, platter, branch are added to things.js. castle.js wing() moves lamp and fire for loose things to the room one stands in; calm:true gives the quiet light (uEmbers.w = -1 in the shaders). bake() keeps its masonry darker because it is lit a second time.
- Pictures: spot_dining, spot_dining2, spot_dining3. Test: testing/dining.js.
- Still to do from the pictures: throne hall, royal bedroom, kitchen, alchemist's library, forge and smithy, tavern, inn with cellar, attic bedroom, autumn street.
- hollowOut() in buildings.js cuts away what the outer towers push into the castle's rooms.
- Known: "things force" fails now and then on GitHub ("moved 1", "still awake 69"), 9 of 9 pass here. It throws furniture at random and measures close to its limits. Look into it.

## 6.6: the throne hall and its galleries

- throne.js is the whole nave: ceiling() (groin vault, one curve vault() in both directions, so the creases lie on the diagonals), skin() (a wall up to any line with gaps in it), lancet() and rose(), canopy(), armour(), galleries(), stair(). It bakes its own light into a mesh of its own (bake) and is then appended to the rooms in castle.js. banquet.js lends column, hearth and ringLight.
- The nave is 10.1 m high. hollowOut() in buildings.js cuts the outer towers away up to there, and the roof slab in stronghold.js is thinner for it. The gallery floor (NAVE.gallery) lies over the ceilings of the side rooms, which end at 5.2.
- Solids can have a base and a step flag: [x, z, w, d, top, base, step]. step blocks hold things and villagers but not the traveller, whose height on dais and stair comes from flight() through climb() in upstairs.js. Tops are measured from the ground, .056 below the floor.
- wing() gives hall and galleries one light. Faces of the gallery that look away from it are baked brighter instead.
- homelife.js knows feast, form, seat and stall, so people sit at the banquet tables.
- Weight: node testing/sim.mjs testing/weights.js. The limit for the castle's rooms is 145000 corners (regression.js); a frame in the hall has about 165000 triangles, before 6.6 it was 143000, with equally many draw calls.
- Pictures: spot_court to spot_court8. Test: testing/throne.js (both stairs, galleries, doors).
- "hole j" failed once on GitHub ("held up for 8 s") and passed on the next run and here.
- Still to do from the pictures: royal bedroom, kitchen, alchemist's library, forge and smithy, tavern, inn with cellar, attic bedroom, autumn street.

## 6.7: the smaller rooms of the castle, the sound of Mortis

- joinery.js is the box of parts for every room after the pictures: loose kinds (bookcase, larder, worktop, desk, stand, plant, flask, globe, tomes, armchair, coffer), greatBed (kind bed with a third number of 2), timbered(), ceiling(), floorOf(), casement(), curtains(), hanging food, oven(), sink(). onWall(m, room, side, draw) puts one on a wall; side is w, e, s (low z) or n.
- chambers.js holds the four rooms: ROOMS, lamps for the baked light, light for loose things (chamberLight), solids. The ceilings stay open where the stairs to the galleries pass (WELL).
- sightlines.js: from inside the castle only rooms seen through open ways are drawn, with their things. ways[] lists the doors; a new room needs an entry in roomAt() and ways.
- hollowOut() in buildings.js now splits the faces of the towers at the walls of the rooms. Before, slivers of them hung in the library.
- pack-sounds.py: "mixes" in sounds.json lays recordings over each other ([source, start, gain, speed, low-pass, decay]); a cue names one with X. curse and cursehit are made that way. Never use the "Magic Spell" takes again, they are synthetic.
- Pictures: spot_chamber, chamber2, library, library2, library3, cook, cook2, cook3. Known: "homelife evening" counts playing children, 1 or 2 of them, and fails when chance makes it none.

## 6.8: the new inn, Goldleaf Lane

- lane.js: outside walls (pane, framing, window), roof(), the houses (inn, smithy, chapel, timberHouse) and their insides (tavern, attic, vault, cosy, nave), loose kinds, and at the end the measures in rooms. rooms[type].lane means laneShell() draws the outside. walls lists what is solid outside [x, z, w, d, top, base]; light(height) gives the lamp and fire for loose things; custom rooms bake their own light (lightUp).
- The inn (type lion, id inn) stands where the old one stood, layout.js supper holds its places for the supper scene. The old type tavern lives on in the quay at Saltmere and in the sky village.
- Its cellar is a room of its own (innvault, type vault), 2.6 m down behind the back wall. PITS in places.js lists the metre cells where the ground is not drawn; keep the room on whole metres. rooms.link joins the two for drawing (buildings.js) and nearest(). vaultFlight is its stair, used by climb().
- upstairs.js: a type may have its own stair and hole. Hall and attic are drawn apart (storeysSeen in sightlines.js).
- Goldleaf Lane: LANE and laneX in places.js (houses, road), onLane() keeps plants away, laneYard() draws road, lamps, fences, cart and lays the forge yard. Beyond 84 m its houses are silhouettes. Walls there are 1.45 times lighter than elsewhere, because the wood is dark at noon.
- destroy.js: source(...reach) lets wide buildings carry further.
- Nobody lives on the lane yet: gold1 to gold5 and the smithy wait for the people of the next version.
- Pictures: spot_lane, lane2, lane3, forge, inn1, inn2, hall1 to 3, nave1, cosy1; home_inn_12_3_up for the attic.

## 6.9: the world without end

- beyond.js holds all formulas for the land outside the old borders: outside(x,z) is how far out one is, wildness() blends hand-made into made land over 75 m. region(), mountains(), plains(), amber(), lakes (one cell of 230 m in two), the two roads (trail() south, gladePath() west, both in layout.js), wild() the height, woods() the density of trees, siteOf() the places. It is pure: same place, same result, no state. Never store anything there but caches.
- country.js raises what siteOf() describes (houses through Buildings.add, a yard through fixed) within 230 m, one piece every 12 steps, everything at once within 70 m, and takes it away beyond 300 m. Furniture only within 62 m. w.sites is the list. Ids are site<i>,<j> and site<i>,<j>h<n>, so s.ruins and s.things work for them.
- peaks.js is no longer drawn. far.js has a fifth ring (vast) out to 920 m; the camera sees 1050 m.
- siting.js says where a house may stand (trouble, choose): free way before every door, distance on all sides. Use choose() for everything that anybody builds from now on. testing/siting.js checks all houses.
- Measured (testing/beyond.js journey): a step takes 3.2 ms on the first 200 m and 2.2 ms after 2.7 km. The first building of a kind costs up to 0.3 s once.
- Upstairs r.room is a copy; enclosed() in buildings.js returns the room itself. Before, everything vanished in the attic (testing/indoors.js needs a hung, shut door to see it).
- Ground tiles drop their skirt inside PITS, else a green wall hangs in the cellar.
- Pictures: wide_<kind>_<number>_<turn>_<hour>[_high], sky_<x>_<z>_<height>_<yaw>, spot_west, south, cellar.
- Not done: people in the hamlets, the map page (it only knows the old country).

## 7.0: animals, soil, burial grounds

- Animals: art/animals.bin is made by art-tools/convert-animals.sh from the glb files in E:/MY GAME/assets-source/animals (CC-BY, credits in art/ANIMALS-LICENSE.txt and on the settings page; keep both). herd.js reads it. "Clipped" kinds (stag, deer, elk, moose, bear, horse, wolf) play the artist's movements: herdPose() mixes idle, eat, lie, walk, trot, run, hit, bite, howl, sit, rear from the same facts critterPose() uses. "Fitted" kinds (cow, boar, pig, sheep, hen, rooster) got the game's own skeleton: frameOf() returns the measured frame. kin{} says who borrows whose body (fawn, fox, dog, hrim). Stride lengths are measured, so feet do not slide: strideOf().
- limp.js: a dead animal is one rolling trunk (physics.js) with chains of joints for neck, legs and tail. It starts from b.pose, its last living pose. limpSkin() gives the skin matrices, bonePose() the skeleton on the same joints (rigBones in critters.js). Birds have birdBones().
- dirt.js: the soil. A grid of 12.5 cm over the metre grid, in chunks of 4 m, only where something happened. cut = firm ground taken away, loose = earth lying on top; ground = nature - cut + loose. Never erase earth, move it: scoop, pour, press, plough, fling, crater, spadeful, dent. slide() lets steep slopes run (REPOSE loose, FIRM firm). wet makes mud. land.base() is nature, land.ground() the truth, land.bare(x,z) says no grass here. holds[] are graves whose walls must stand. Saved in s.dirt as text.
- graveyard.js: s.fields. seek() finds a field, labour() is the work (trees, stones, level, fence), sow() turns the levelled field into land (padded() in terrain.js) once nobody looks. mortal.js: check, fetch, wrap, lift, carry, (clear, lift, carry), dig, gather (meet in the village, march in pairs, tribute), lay, speak, fill. s.stumps[id]='out' means the tree and its stump are gone.
- Pictures: act_herd-<wild|farm|run|rest>_<s>, act_decay-<a|b|c>_<hours>, act_soil-<dig|crater|trail|mud>_<s>, act_grave-<clear|level|fence|dig|march|tribute|speak|after>_<s>. Tests: soil, limp, mortal second.
- shovel.js: the shovel is tool 12 (SPADE). p.load is the earth on the blade in cubic metres, p.scrape the lowered blade. World.dig() loads, stepShovel() tosses, throws and pushes.
- cloth.js: Sheet is a simulated cloth (points, threads, air pressure, capsules from bodyCaps(), hard limit on stretch). Its mesh is live: renderer re-uploads when mesh.stamp changes. The traveller's cape uses it; the capes of others are still skinned.
- tween.js: what is drawn lies between the last two steps (people are stepped 30 times a second, the rest 60). game.js calls remember() before a step and between() round drawWorld. Anything new that moves and is drawn from its own fields belongs in there. Unevenness fell from 0.81 to 0.
- Cloaks of others within 9.5 m are real cloth too (five at most): uncaped() in body.js, drapeCape() in cloth.js.
- bodyCaps(B,mounted,skirt,bulk): a cloak must know the skirt rings (robe 4, tunic 2) and armour under it. swingRings() gives robes, skirts and tunics their swing.
- Still open from the user's list (2026-12-28): wardrobe (put clothes on and take them off), better joints and weights for people, then better character animations; after that castle people, hunter + butcher + bow, money.

## 7.1: graves with somebody in them, endless sea, joints, wardrobe

- remains.js: who is buried lies in the grave (bedOf: bones on the back at DEEP). shown() is how much of the body the soil has given back, aimGrave() what the crosshair finds, exhume() makes it an ordinary fallen body again (g.empty, a.fall, people forget they knew, so it can be found and buried anew). a.diedAt is kept at burial. spadeful() goes deeper in the earth of a filled grave.
- dirt.js: steep cells in cut ground get wall(): banded earth with a face of its own. Only where little lies loose, or heaps turn into chequers. terrain.js drops tile skirts beside open cells (they hung through the graves as green sheets), and a change on a chunk renews the neighbouring tiles too.
- harbor.js drawSea(): the sea is laid in lengths of 160 m along the endless coast, fine near by, coarse far off, out to 900 m from the shore.
- sculpt.js: bones 28 to 31 are half way bones in elbows and knees (HALVES, made in skin()); refine() gives every finished body its finer weights, and a waist that bends over a hand's length. uBones has 96 vectors; devices with little room (r.few) keep the old 84.
- cloth.js: outside() also takes blocks (walls, posts, trunks from space.around) and bodyCaps() a broom frame. The body has the last word after the thread limits; arms only nudge. A sheet may be free (lay()): the cape on the ground.
- wardrobe.js: s.wear (garments, outer layer, dyes), wearRole() names the body model 'wayfarer+...' and registers its look; pose() still needs a.role 'wayfarer'. s.coat is a cape on the ground.
- Pictures: act_corpse-<walls|half|body|bones>_<hours>, act_wear-<usual|robe|plate|shirt|bare|fur>[-front]_0, act_coat_30. Tests: remains, joints, wardrobe.

- dirt.js build(): SX/SZ move the points at the rim and foot of a steep face onto the smooth contour of the blurred hole; squares with one odd corner are half wall, half grass.

## 7.2: a body made anew, rags

- flesh.js: heart, lungs, belly, vessels, eyeballs and muscles on the rest pose; stages(u,rot) says how far each has come; drawMending() draws them all. raise.js drawMended() lifts the body (pose action 'ascend') and sets it down. healTime() is 0 up to rot .12, else 5.5 to 12 s. a.risen covers digging and healing: tests must wait for it.
- render.js uMend (SKIN only): the rot argument of draw() may be an array [rot, mode, y, z, w]. Modes: 1 skin behind the wave (y front, z hair, w dirt), 2 clothes only (y tatter, z opening over the chest, w dirt, rot = how far they sink onto the bones), 3 what the wave has not reached, 4 muscle, 5 organs. Vertex and fragment shader share the formula of the wave (reach / gv).
- body.js: naked() is the body in a linen shift, garbed(role,'rags'|'plain') a look of its own (role~rags), drawDead() for corpses, drawLiving() for everybody in rags or dirt.
- reclothe.js: a.garb, a.dirt, a.lost, a.needs (look, wash, chest, ask, sew, tools, earn). a.chest: the old clothes at home are used up. Later the shops belong in here.
- gear.js (tools, workplaces) and work.js (key-pose tasks) are the beginning of the new animations; stations.js draws workplaces. A task's name is an action: set a.action to it.
- Pictures: heal_<role>_<from>_<to>_<hours>[_close|_nigh], raise_life_<s>_<hours>, raise_grave_<s>_<hours>_true, move_<role>_<task>_<side|front>. bash testing/shot.sh <scenes> builds and shoots. Test: testing/reclothe.js.
- work.js: a task is a loop of key poses (r, l hands; lean, twist, hip, crouch, roll, lat, fwd, head, look; a = free number for the tool). hit:1 marks a blow. tools() places what is held, beat is heard (beats(), near the traveller only), at names the workplace in gear.js. clip: plays one from the artist's library instead. Negative twist winds up to the right.
- motion.js animatedPose() closes the gap between two actions: the difference is taken once, in the joints, and fades. pose() returns root for it. gesture() holds the idle habits and the wave (a.wave). citizens.js: a.pace (weight in starting and stopping), a.turning, a.surge.
- townsfolk.js: plain data for new people (newcomers, looks, posts, beds, words). A new person needs a line in each. testing/townsfolk.js checks that places are free, that no workplace blocks a door, and that everybody gets to work.
- Next: hunter and butcher with a bow (bow, arrow, quiver, chopping bench and the task 'skin' are ready in gear.js and work.js), then money and the shops.
- 7.2.1: 7.2 stopped whenever somebody died, because impact.js used drawDead without importing it. The simulation suites never draw. testing/fallen.js draws the dead at every age; before a release also run a no-undef check (eslint) over *.js, since esbuild does not report missing names.
- 7.2.2: kin.js greens needs an entry per town (the lane had none: a child of the butcher stopped the game). w.forgiving (real builds only) lets a fault in one person's mind or picture pass; tests still throw. testing/soak.js plays with skipped days and deaths, testing/undying.js follows one body through death, decay and return, both with drawing.
- sheath.js: scabbard and sword as one chain from the pelvis; DRAWS holds the times. sheathing() for the body, eyeDraw() for the first person. The scabbard mesh in props.js must stay wider than the blade: testing/sheath.js.
- body.js wornOf(rot,grow,hours), rustOf(hours): decay of cloth and iron. Pictures: ragged_<role>[_back], move_me_draw_<front|side>, drawneye_<s>.

## 7.2.3: the crash log

- crashlog.js: report(kind,error,more) writes every fault to localStorage and, on the claude.ai page, to its database (collection crashes). Read it at the start of every session: db_query on the artifact, newest first. Save the rows as a file and run node testing/decode.mjs <file>, or decode.mjs "<build>" "<stack>", for the lines in the source. It needs maps/<build>.json, written by every production build and kept out of git: never delete the maps of versions that are in use.
- VERSION holds the number; the build adds the time. Raise it before each release. testing/crashlog.mjs breaks the finished game on purpose and checks the whole way.
- testing/cloud.sh push now sends only what changed (.git/cloud-last).
- 7.2.4, workshop.js: bodies are modelled in a Worker made from the page's own script (game.js serves when there is no document). buildBody() and naked() return a stand-in until the real model arrives; anything new that is slow to model belongs in work{}. Without Worker the old way runs, one model every 20 steps. testing/startscreen.mjs measures the start screen: 1698 ms a picture before, 19 to 34 after on this PC.
- Still slow here: 29 s until the title and 5 s to enter the game (World is built twice). Look into it when loading comes up.

## 7.3: bow, hunter, butcher

- bow.js: tool 13 (BOW). stepBow() draws and shoots, loose() starts an arrow (also for others), lob() solves the angle, step1() flies it and finds the hit, placed() says where a stuck arrow is now (fixed, in a loose body, in somebody alive or fallen). w.arrows is never saved, s.arrows is the quiver. archer() places bow, nock and hands for the body; wield 13 with raised, draw and aim works for everybody, not only the traveller. bowMesh(k) is the bow bent by k.
- hunt.js: a.prey (not saved) runs seek, stalk, aim, watch, fetch, open, carry. A carried body has b.carried and is moved by shoulder(); tween.js keeps it with its bearer. forSale marks what lies on the butcher's table; s.larder is his stock, a.coins what Garrick has earned (the beginning of the money).
- Pictures: bow_<seconds>[_out], chase_<step>_<seconds>, chase_table_<s>, move_<role>_<bow|creep|yoke>_<side|front>. Tests: testing/bow.js shots, game, hunt.

## 7.4: money, shops, homes

- money.js: s.purse, a.coins (a float, show it with coinsOf()), s.econ {at, day, treasury, paid, outlaws}. stepMoney() pays by the hour that has gone by, so skipped days count; nextDay() settles food and taxes. shopping() is the daily walk (a.trip, not saved). dropCoins() leaves s.bags.
- shops.js: GOODS and KEEPERS are plain tables: a new good or shop is a line there. s.shops stock, s.own what one owns for good, s.arms tiers, s.pack provisions. bite(), bowPower(), armour() are the only places where equipment changes a fight. The page is 'shop' in pages.js.
- estates.js: s.estates (levels 1 to 3), s.farms, s.built, s.leaky. Decisions fall once a day after half past ten. open() says where a field or house may lie. ruins with poor:true are left alone by mending.js until the owner has paid. a.house overrides the bed table (own() in routine.js). farmAt() keeps grass, shrubs and trees away.
- Pictures: estate_<house>_<level>[_side], crops_<stage>, newhouse_<stage>. Tests: testing/money.js flow, shops, walk, home, land; testing/shoppage.mjs (build with --test first). bash testing/scan.sh finds undefined names: run it before every build that goes out.
- hold.js lays out the inventory and the shops; bag(w) is the plain list of what one has. icons.js draws every item picture from the real mesh with a small software rasterizer (testing/iconsheet.js makes a sheet). layTalk() sorts what encounter() wrote into speech, facts and choices.
- parley.js: speaker() and mirror() are stand-ins drawn behind a page. The world does not step meanwhile; game.stand.view() gives the camera, and the stand-in has a clock of its own. Never write to the world there.
- testing/shoppage.mjs [tall] walks through all of it on a phone screen. Only one browser at a time on the PC (6 GB).
- 7.4.1: bow.js archer() is the stance in body space, handPath() the way of the string hand from one shot to the next; the first person uses the same path (rider.js aimBow). p.shotAt/p.shotDraw drive it. Flying arrows are drawn thicker with distance, or nobody sees them. art-tools/patch-sounds.py rebuilds single cues when not all sources are at hand.

## 7.5: wood, burdens, crafting

- woodcraft.js: cut.d holds the depth of the notch in 24 directions; notchMesh(cut, whole|stump|butt) builds all three parts from it. plan(b, at, forward) decides whether a stroke cuts across or along; Timber.sever() and rive() do it. Logs carry part (.5, .25), R, r0/r1 (taper), limbs [[place, angle, length, seed, strokes]], mark, butt: see extras in timber.js, which are saved.
- carry.js: one timeline u for lifting and laying down, for logs (Timber.grip), bodies (h.shoulder, bodyPins -> fall.pins) and carcasses. burdenOf(w) tells motion.js and rider.js.
- craft.js: RECIPES are rows; bench() is the live stand-in at the mat; steps name tasks in work.js. camps burn 24 hours. Materials live in s.provisions, with mat:1 in GOODS.
- fall.under: a body covered by earth is neither drawn nor found. settleOn() in dirt.js decides.
- Things already called branch are candlesticks. A cut bough is 'bough'.
- Tests: wood, carry, craft, bury, craftpage.mjs. Pictures: wood_*, carry_<kind>_<sec>_<side>.

## 7.6: the book

- book.js: leaves() lists every page as a function that fills a leaf, left and right in turn; a map leaf is followed by null. --u is the unit all sizes are made of. turn() clones the leaf for the 3D flip; drawNow() first draws its canvases.
- living.js: LIFE says in a few words what moves in each cell of the four sheets (art/book/*.webp, 4 x 3 cells on white, multiplied onto the parchment). painter.js paints a picture stroke by stroke and keeps it in IndexedDB (vesperfall-book), or localStorage when that is missing.
- onChart() bends world coordinates onto the painted map by its anchor points (HARD). A new place needs a line there and in CHART.
- The art was made with the owner's Codex; prompts and originals are in E:/ClaudeData/work/book. Fonts: IM Fell English and Reenie Beanie (OFL), Homemade Apple (Apache 2.0).
- game.pose() is the frame for choosing a view; wantPicture is taken in the same breath as the frame is drawn, because the canvas is not kept.
- Test: testing/bookpage.mjs [tall].

## 7.7: human ragdoll

- ragdoll.js: rigid parts and joints, solved in 9 small steps per tick (positions first). Knows nothing of the game: env.touch() reports contacts. TONE is how long the muscles hold, LOOSE the friction in a joint. Contacts stop motion but let out what was already inside slowly, or feet that start in the ground fling the leg.
- impact.js: doll(s) builds one from s.bind, s.rb saves the parts, s.points stays the interface for everybody else (hands, earth, arrows, carrying). Falls saved before 7.7 are read once with stringPose().
- tumble()/stepTumble()/drawTumble(): the same body for the living. a.tumble is never saved.
- Tests: ragdoll falls|keeps|tumble. Pictures: doll_<id>_<blow|blade|run|push|table>_<sec>, tumble_<id>_<sec>.

## 7.8: water and matter

- flood.js: a grid of 128 x 128 cells of .3 m round the traveller (toroidal, moves along), virtual pipes at 20 Hz. The ground under it is land.floor, so holes and heaps count; houses are shut cells, river and lake cells are fixed at their level + rise. RAIN, DRINK (soaks in), DRY (sun). waterNow(x,z) is waterAt or the flood: use it everywhere except for where beasts are put. pour(x,z,V,r) and draw_(x,z,V,r) add and take cubic metres; ensure(x,z) works out the ground at once for a spell. Import ./flood after ./terrain users: world.js depends on the order.
- matter.js: forms (s.matter keeps the choice), tapMatter, holdMatter (from magic.js stepCast, w.cast.form/load/ball/mark), dropMatter -> w.masses, stepMatter, drawMatter. level() moves loose earth back into cuts and keeps the volume; a layer thinner than 3.5 cm is taken back by the grass. w.whirl is the whirlwind. Regrown trees grow in w.sprouts.
- ragdoll: a cut limb has a ball at both cut ends. Rest is judged by how far the points have come (d.ref), not by speed: joints tremble by a few thousandths of a radian for ever.
- Pictures: flood_<x>_<z>_<seconds>_<yaw>[_pit][_dry], matter_<earth|water|air|nature>_<seconds>[_thrown][_out]. Tests: testing/flood.js, testing/matter.js, testing/wheel.mjs [land|port|desk].

## 7.9: settlers, atlas, start

- settlers.js: peopleOf(site) is pure, like beyond.js. populate() puts them into s.actors when a place is whole and within 150 m, depart() takes them out before strike(). They carry a.far, a.town = site id, a.calling. s.far keeps only the dead, trust and three memories. a.far people take no part in money, estates, births or burials of the Vale. posts[a.id] is set at run time. Looks: settlerlooks.js (far0 to far9).
- atlas.js: s.atlas = {seen: cells of 120 m, found: site ids}. ink() draws the page on a canvas in the shape of the page. Book: this.wide switches between the two maps.
- Start: render.js hands all programs to the driver in the constructor (program() is lazy, settlePrograms() waits at the first picture). The game awaits r.decoded, builds the world, then calls r.setup(). Tests use r.ready, which does both. punch() in glaze.js skips triangles outside the box of a window. node testing/boot.mjs profiles the start (ANGLE=d3d11): 47 s before, 24 s after on this PC.
- Pictures: settler_<kind>_<number>_<who>. Tests: testing/settlers.js, testing/atlas.js.

## 8.0: drops, soil, drains

- drops.js: w.drops, a particle fluid (double density relaxation, pairs found once with a spatial hash, one step of 1/60 s, up to MOST). kind 0 loose, 1 held by the spell (pulled to w.orb), 2 thrown, 3 spray that does not count. Resting or sinking drops go into flood.js with pour(); flood.js gives drops out at edges higher than .2 m (over -> spill) and through take(). ground() and poolAt() are caches.
- Balance: cells + w.edges + drops + flood.gone (soaked in, dried, left the window) + drains.held + drains.ran + drops.lost (into rivers) is constant. testing/flood.js drops checks it.
- flood.js: hollow(x,z) is a small relief that is not drawn, so that puddles have shapes. soak 0..1: the soil drinks everything below about .6, nothing at 1. Rain lands as HITS single drops per tick. The mesh carries the depth with its sign, so the shore is where depth is 0; tiles are drawn when anything within two cells is wet (else straight cuts). normal.x of a vertex = share of muddy rain water, 0 on rivers.
- render.js renderDrops(): spots are added up (R how surely water, G metres of water, B distance) in a half float picture with the depth buffer of the scene, then wetFS lays a refracting skin over a copy of the scene, only inside the box round the drops. Without post processing plainDrops() draws beads.
- drains.js: GRATES, MOUTH, SLUICE; s.drains = {open, held, ran}.
- Bloom (place 5 in the armory) is hidden: learned() is false for it. Nature patches: garden() in meadow.js, s.gardens entries have s = size.
- Pictures: drain_<street|mouth|wheel>_<seconds>[_shut][_storm], flood_..._full starts with soaked soil. Tests: testing/flood.js shower, drops, drains.

## 8.1: deluge, far water

- deluge.js: s.deluge = {stage 0 to 2, bags, raft, saved}. floodMind() is asked before all other work in citizens.think: a.flood.job is bags, go, stay, roof, raft or aboard. Height above the ground is always a.perch. Only people near Bellwick (|x| < 45) react. refuge() is the first dry place on the road, landing() the place where a raft can lie.
- The raft is a deck: land.raft and raftTop() in terrain.deck(). route() is a breadth first search over the water in steps of a metre, afloat() says where there is room.
- sweep(): drag against weight for loose bodies; strikeWall() with owner 'flood' for walls where the current is above 2 m/s and the water deeper than .45 m.
- flood.js: rise goes up to 2.25. stream(x,z) is the current of the river over its banks, wave = time of the last wave. House cells are open with a sill (.1 at the door, .6 at walls), roof cells get no rain. Cells at the border of the window take the level of the river or of the far water.
- farwater.js: beyond the window, water is worked out from film (mean depth of rain on the land), brim (up to where the hollows are full) and rise. Cells that come into the window start with the same numbers.
- Pictures: deluge_<street|roof|raft|refuge|bank>_<seconds>, flood_..._film_far. Tests: testing/deluge.js people, swept, walls.

## 8.2: the look of water

- The fault of 8.0/8.1 on the phone: the near water was made of small sheets that shared a budget per picture, always starting at the same corner. At 30 pictures a second it ran dry and whole squares were never drawn (dry rectangle round the traveller, straight cuts). test pictures set flood.hurry and never showed it. Never share out visible things by a budget in a fixed order; testing/watersurface.js whole checks that every wet cell is drawn.
- waterpaint.js: the only program for fresh water (kind 34; removed from the big shader). Mode 0 sheets with their own depth (rivers, lakes), mode 1 far land (static mesh, uBrim = how full the hollows are, level of the river), mode 2 the near water, one grid that reads flood.look()'s picture of the cells (y relative to the eye, signed depth, current) with biquadratic filtering, plus foam in a second small picture. Units 3, 4, 5, 7 are borrowed and given back in done().
- renderer: flood(field) queues the near water, paintWaters() copies the scene first (pondOf().copy; alpha is distance) for refraction and for reflections marched in the picture. Without post processing (light, low) it falls back to plain blending. Without WebGL 2, plain() fills a mesh.
- Colours were measured from the owner's clip (1000457739.mp4, uploads of 2026-12-29): thirst = absorption per metre, glow = scattered light, turquoise, teal, dark blue.
- flood.js drift(): the current carries its own momentum (MacCormack-free semi-Lagrangian on the net fluxes, limited to 3.2 m/s times depth) and foam F, born where water dives or is pressed together. KEEP = what a pipe keeps per beat. look() works out the target once per beat, draw() eases towards it.
- water.js Ripples.even(): many drops in one place pressed the ring field to its limit, and the shader painted that white.
- farwater.js: sheets are made once, five rows per picture, and never again: rain only changes two uniforms.
- Quick checks: node testing/glsl.mjs (compiles the water program in seconds), testing/watersurface.js whole|calm|torrent|cost, node testing/gpucost.mjs <scenes> <html...> compares two builds. Pictures: water_<river|falls|lake|pit|deep|rush>_<seconds>[_storm].

## 8.3: gouache and pencil

- brushwork.js: structure tensor, anisotropic Kuwahara twice, flow lines, then three sheets (paint, draw, wash) on a small WebGL canvas of its own. Heavy passes run in tiles with a breath in between; a black sheet or a lost context returns null and painter.js takes over. painter.js studio() shows the sheets stroke by stroke. testing/brush.mjs <jpg...> tries it on pictures at hand.
- book.js: nextOne() is the empty page after the last picture; turning pages is never blocked by painting any more, and saving has a time limit.
- testing/glerr.mjs <scene> names the call that upsets WebGL 2. cutter() programs must be settled when they are made.

## 8.4: no lag after a flood, nothing changes by itself

- The owner's rule of 2026-12-29: the picture quality never changes on its own. adaptive() only counts pictures; 'auto' in old settings becomes 'balanced'. r.lazy (sun shadows every second picture) is fixed by device: on for touch. Do not bring back any automatic step. testing/steadyplay.mjs checks it.
- physics.js drift(): what floats in calm water leaves the solver (b.adrift): it rides on the level, takes the current, and feels walls and neighbours 8 times a second (3 when nothing moves). Any change of its speed from outside, wake(), a hand, fire or a current above .8 m/s brings the full physics back. b.lain = level of the water in which a thing came to rest; stepFlood wakes it only when that level has changed by 4 cm. Before, everything in water was woken every 24 steps for ever.
- drops.js: things are sorted into cells of a metre before the drops ask for them.
- spare.js: may(who) / made(who, f) give every kind of builder 3 ms per picture, debts are paid later. On only between freshPicture() and pictureDone(), so tests and lab pictures build everything at once. A jump of 12 m clears it. w.spare is the allowance for cutting houses ahead (stepBlazes), per picture and not per step.
- workshop.js also makes animals (kind 'beast') and the pieces of furniture (kind 'parts'). critter(k, detail, true) makes one at once, for those who measure it.
- view.js: the flood is drawn behind closed walls too (flood.inside() picks the squares of the room). Never put water inside "if(!r.enclosed)".
- Foam: only where water really drops (dive > .45) and runs (> .8 m/s), or is pressed together. Running down a meadow is not white.
- Tried and removed in 8.4.1: four samples per point (MSAA) at 1.2 points per pixel instead of 1.6 points. It looked the same and shaded 44 % fewer points, but ran slower on the owner's phone (Adreno 730). Shading points is not what holds that phone back.
- Timer: Settings, Frame rate on: "game" = steps, "drawing" = script of the picture, "chip" = graphics (EXT_disjoint_timer_query_webgl2). Also in the row 'run' of the crash log.
- Tests: afterflood calm|carried|cost, steadyplay.mjs, lagprobe.mjs (a flight in the real loop; crashes the driver of this PC now and then). Pictures: froth_<seconds>, indoors_<yaw>.
- Known: testing/regression.js "Lethal sword and axe sweeps" fails now and then on the GitHub machines (a cut body is not yet at rest after 5.6 s), with untouched 8.3 as well (run of 2026-12-29), never on this PC.

## 8.5: the map is the real Vale

- art/book/map.webp is made from the game itself. To make it anew (after new buildings): scenes survey_<x>_<z> of testing/watch.js (72 of them, list in the comment of stitch-map.py: right = -156 + 48 c, up = -81 + 28 r, z = -up / sin T), then art-tools/stitch-map.py shots vale-full.png 8, sim.mjs art-tools/shore.js > shore.json, calm-sea.py, paint-map.mjs (brushwork.js in 12 pieces at 3040 wide), map-page.py.
- The survey camera has no perspective (orthographic, leaning .93 rad), so all pictures fit whatever the height. It switches the grove light off: near the sea level camera the forest air took high ground for the nearest leaves and drew them black. That was the camera's fault, the light of Mothlight Wood is untouched.
- The picture in the book is then repainted by the owner's Codex (their wish of 2026-12-29) from vale-sea.png at 1536 x 1024 with book-map.jpg for the style: prompt, template and result in E:/ClaudeData/work/book/vale85. Always measure afterwards that nothing moved (first time: median .25 m, worst 3.5 m), then map-page.py. The version of the game's own brush is what paint-map.mjs makes.
- book.js onMap(x, z, y) is the only formula between world and page. CHART holds true places and how far below them the name is written. testing/map.js checks both. The moving details in water() use the same formula.

## 8.6: the painter sees more, the map in the hand

- renderer.sitting(W, H, share, draw): the view inside the frame is drawn once more at 1440 x 900 with preset 'studio' (far leaves, large shadows), then once without a sky (skyless), so that alpha says how far things are and 0 means sky. Gives {picture, far, night}. The screen is redrawn in the same breath and shows none of it. About .7 s here.
- brushwork.js, the order: LIGHT (tones of the view opened up, teal firs to green, teal sky to periwinkle, gold lights, violet shade; night stays dark through k.w), direction, two small Kuwahara passes, LINES (red: tones, green: jumps of distance), GLOW, PAINT. The owner's reference is uploads 38d36020: crisp small forms, thin lines, pastel sky. Never paint from a copy of the screen again, that was small, dark and smeared.
- The pencil drawing is gone (owner's wish). The first lines of a painting are the sheet 'draw'.
- lens.js: zoom and pan for a sheet inside a frame. Names keep their size through --z and the CSS property scale. It stops pointer events, so a stroke over the map turns the page only when there is nothing to move.
- book.js: table() is the frame with its buttons (they lie outside the sheet; 'Beyond the Vale' was hidden under the close button before), DOORS are names seen from near by, fromMap() turns a point of the page into land, s.flag is the mark, game.hud() shows its arrow and takes it away within 5 m.
- Tests: testing/mapzoom.mjs [tall], testing/paint.mjs <scene...> (scenes view_<x>_<z>_<yaw>_<hour>). On GitHub: scenes that begin with art_ are painted; the browser checks now include steadyplay, bookpage and mapzoom.

## 8.7: ways are kept clear, green comes back

- upkeep.js, built like mending.js: look() notes every 4 s what is in the way in s.chores (log, raft, litter, hole), stepUpkeep() sends people by day after WAIT game hours, upkeepWork() is one pair of hands (a.chore, a.job.kind 'chore'). Beyond 62 m or while one sleeps atOnce() does it, one thing every half hour of daylight.
- Owner's rule: holes are filled only when very necessary, that is .32 m deep, .35 m2 large and on a way or before a door (onWay, atDoor); the earth comes in sacks from a pit 17 m or more away. Every other hole stays. Things the traveller has put down whole (ids that begin with x) are never taken; furniture carried off by water goes home with things.js putBack(). Wreckage of a house that is being mended is left to mending.js.
- Before 8.7 nobody was responsible for logs of owner 'player', and a raft whose crew was stuck on the dry street never got r.beached.
- dirt.js: every point has green 0 to 1 (saved as a third string), touch() puts it back to 0. grow() runs through three patches every 20 steps: about 36 game hours to full green, sooner in rain, never on ways. There marks below 7 cm vanish in a day, up to .33 m in a few days. A patch with nothing left is removed. bare() asks for plants (green counts), dug() for movement, paving and physics (green does not count).
- One game hour is 50 s. Tests: upkeep log|raft|hole|litter|green|night. Pictures: green_<hours>, chore_<log|raft|hole>_<seconds>.

## 8.8: painted clothes, kinds of bodies, people from parts, painted weapons

- The owner's idea: show our models to Codex (image generation), get a better painting, put it back on the 3D model. watch.js sheet_<role>_<points per metre>_<depth>[_pale][_mask] draws the template (front, side, back, side without arm, 1536 x 1024); Codex paints over it and keeps the outline; art-tools/pack-wear.py lays every view exactly over its mask, takes the ground away, evens undyed cloth and writes art/wear.webp (4096 x 4096, twelve sheets, weapons along the lower edge). Order there = SHEETS in wear.js. Paintings and briefs: E:/ClaudeData/work/people (go.sh, arms.sh).
- wear.js: outfit() says which sheet somebody wears, sew() gives every point its place on it. In aInfo.x the hundreds are the sheet (13 = weapon), aCol = (x, y on the sheet, dye packed 7-7-7). The village shares undyed sheets; the dye takes on neutral colours only, so leather and brass stay. A triangle must lie on ONE sheet (twins). SKIN fragment: the views are mixed by the normal; the bones say whether a point hangs on the arm. vPlan.w: 0 body, 1 arm, 2 hand, +4 dyed anew (scarf, trousers of the traveller).
- body.js piece(sheet, dyed, make) sews one garment onto another sheet (fur = Orr's, strap = traveller's, aprons = goodwife's, men's aprons 'plain').
- shapes.js: usual, lean, strong, stout, heavy, aged, child: factors for chest, waist, hips, arms, legs and a belly. The body is bent in artist.js maps(), clothes follow because they are wrapped round it. girth() widens skirts.
- Children: looks with young:1 use the flat body and childlike() in artist.js, a face of its own proportions. Never shrink nose or jaw by the old factors, that gave snouts. Pip, Robin and Tib are kidpip, kidrobin, kidtib while small (SMALL in crowd.js) and get their adult model when grown; other children become a stranger like themselves (grownFrom).
- crowd.js: 30 men, 30 women, 18 children from parts, always the same ones. New people: stranger(woman, old, u), childOf(looks, mother, father, girl, u). They are built when first seen (invented() keeps them out of the title screen's work).
- arms.js: painted twins of sword 0 to 2, axe and shield (mesh.fine); SceneFrame.draw swaps them in. Models of guard, axe head and shield are new.
- Tests: crowd looks|life. Pictures: model_<role>_<deg>_<high>_<mid>_<detail>, outfits_<deg>, steel_0, arms_a|b. Cost: testing/crowdcost.mjs <page>...

## 9.0: law, church, whole lives, new villages, lasso

- law.js: s.cases, one entry per crime, phases report wanted held cell summon hearing back jail condemned march gather last drop done|cold. stepLaw() moves cases on every 15 steps, stepScenes() runs the spoken scenes, stepRope() holds whoever hangs, lawMind() is what each person does (a.law = {id, as: reporter officer suspect prisoner herald witness kin crowd priest}; a.plot before the deed). skip() resolves everything after a jump of more than 2.2 h. natureOf(a) from -1 (wicked) to 1; PILLARS never commit crimes. BOUNTY, KIND. a.bound = hands behind the back (motion.js).
- gallows.js: the scaffold at JUDGE (-38, 34): model, boxes, scaffoldAt() is part of terrain.deck(); land.trap opens the hole. layout.clear keeps trees away.
- faith.js: evening prayer in the chapel (16.05 invitation, 17 to 18 service), a.vigil single prayers, confession. Pose 'pray'.
- lives.js: a year is ten hours (kin.js yearsOf). a.dob for those who were there from the start. a.elder 1 or 2 changes the look (body.js faceKey: role^1, role^2, and role%n for an heir with another face; buildBody strips both). passAway() with heirs for POSTS; the tale's people wait until told(s). Weddings: s.wedding, s.pairs. s.annals for the book.
- growth.js: families arrive every 30 to 46 h (growAt), houses for newlyweds (s.wish), villages (s.villages, seekVillage beyond the rim beside the roads), at most 80 people in the old Vale; people of a village farther than 165 m are a.away and not in w.folk. estates.js raiseHouse, breakField, lotAt; graveyard.js prepare() fells and levels a lot (s.lots), glade() clears woods.
- lasso.js, tool 15 (key L): w.rope {phase swing fly on coil}. Caught people get a.fall while alive (think() and target() skip them, view.js draws them with livingPose). a.tied: pins hold wrists and ankles. handOver() when a guard is within 3 m. p.cargo: across the horse.
- shovel.js aimed(): earth thrown at the ground close by lands exactly there.
- valecheats.js: shortcuts in the cheats menu.
- Tests: law, faith, lives, lasso, valecheats, gravedigger. Pictures: law_<hall|crowd|drop|cell|empty>, prayer_<s>, wedding_<vows|feast>, village_<h>, lasso_<swing|fly|on|tied|carry|horse|deer>[_first].

## 9.1: glass, light, ropes, a real rescue, and work for the second core

- The black blink over flooded ground and distant hills: the wide shadow map (farMap, render.js) was drawn and read in the same picture, while it still hung on texture unit 4. Tiled chips (Adreno) then read it empty: everything beyond the near map was in shade for one picture. In a flood that happened four times a second, because every crate that came to rest raised town.revision. Now there are two maps: farNext is drawn, and swapped in at the next begin() (fresh, atOnce after a jump over 40 m); unit 4 is empty while drawing; view.js counts only houses and trees (revision minus town.small). Never read a target in the picture that draws it without unbinding it first. testing/blink.mjs flood|castle [n] counts what goes dark for one picture.
- The picture buffer has 24 bits of depth on WebGL 2. With 16 bits and a near plane of 6 cm, walls a metre apart fought at 60 m.
- Windows: nothing glows amber by day. Real panes (glaze.js, kind 35) are looked through close by; further off, and upstairs, glazedRoom() in the fragment shader shows a room with floor, back wall and lamp (kind 37, Mesh.view()). aInfo.z is the height above the middle of the window. uDusk (r.dusk, windowlight.js duskOf) brings the lamps up. windowlight.js: a pool of light on the ground before every window (kind 38, one mesh per house) and a glow. The castle still has its old lit slits.
- lasso.js: phases swing, fly, snare, on, coil. The loop is a line of points made anew in every picture (circle(), girthOf()); whirlOf() and flingOf() drive the hands (rider.js, motion.js). tie() takes TIE seconds: p.tying, tyingOf() gives camera, hands and body their places; knotsOf() how much is wound.
- ragdoll.js ties: ropes between two places of one body, pulled equally at both ends. Never hold a tied body with pins measured from itself, that is a motor. wriggle() is balanced too. fall.ties is saved.
- Whoever lies (a.fall, a.tumble) no longer pushes the walker aside: a living body on the right shoulder used to push to the left for ever.
- deluge.js: a.board = {legs, i, at, from, deck}; setOut() and under() take people from the ridge to the eaves, down to the raft or through the water, to their place and later ashore. r.boarding and r.landing hold the raft still. New movements in work.js: pole, reach, clamber, roofdown, huddle, lookout. testing/raftlog.js prints who does what and every jump.
- Second core: sendPlan()/cutPlan()/planBack() in shards.js cut houses ahead in the workshop (3 to 4 ms of every step before). testing/planback.js proves the pieces are the same.
- render.js lay()/lift(): vertex array objects, one call instead of six for each thing drawn. testing/samepicture.mjs compares both ways point by point and counts calls. r.plainly = true switches them off.
- crashlog.js also reports a page that was closed without warning while loading.
- GitHub: bash testing/cloud.sh run mix <scene...> "<check with arguments>" ..., SUITES=1 adds all suites. testing/steptime.js walk|flood|broom and testing/drawprofile.mjs show where the time goes.

## 9.2: building by hand, hauling, trees that come back

- works.js, after Sons of the Forest (videos studied 2026-12-30, notes in memory vesperfall-building-and-sacrifice): there is no menu. proposals(w) lists everything the piece in the hands could become here, suggest(w) picks what one looks at (w.ghost), build() puts it there (w.setting, guide() moves the log, finish() adds the part). The shield button turns the piece (p.buildMode: free, post, lay).
- s.works.list: sill, post, beam (also rafter and ramp, g:1 when its foot is on the ground), wall, plank (floor, roof, ramp, step), strut, rail, door, rack. on:[ids] is what it rests on. standing() is the whole statics: what is not in it comes down through settleWorks() as real logs. canTake() before anything is dismantled. U = 2.2 m between posts, WR wall log radius: five gapped logs must be higher than 1.62 m or nobody fits through the door.
- Walls collide as rows of round posts (id 'works', stone:true) because boxes cannot stand at an angle. Floors, steps and roofs are not boxes: standOn(), headroom(), keepOut() in world.js move().
- Axe: cutOf() says what a blow would do (trim a post to quarters, open a wall log, break). Explosions: blowWorks().
- haul.js: p.stack (logs on the shoulder beside timber.held), s.sledge (one, 14 logs, p.pull). regrow.js: s.regrow[id] = hour of felling, full height after YEARS = 40 game hours; stumps[id] = 'out' never comes back.
- Cheats: Endless logs, a log / half log in the hands, rack, sledge, a finished cabin (cabin() builds by the same rules), all stumps grow back.
- Tests: works hands|cabin|trim|strut|save|blast|stairs, haul stack|sledge|horse|regrow|uproot|save. Pictures: works_<cabin|porch|inside|night|post|beam|wall|floor|trim|open|stack|sledge|young_h|fall_s>[_first].
- 2026-12-30: auto mode refused testing/cloud.sh push. Killing cloud.sh leaves the repository public: check and hide it.

### 9.2 continued: hunger, the place of sacrifice, building with Grasp

- frail.js: a.thin 0..1, a.frail 0..4 are the modelled stages (faceKey adds '!n', looks[key].thin; shapes.js STARVED, joints/ribs/cheeks in artist.js). a.hungryDays comes from money.js nextDay (could not pay, or no food keeper lives). About WEEK game hours to skin and bones, MENDS hours back. Nobody dies of hunger; children and the king are left out. hungerTalk() = give food.
- altar.js: s.altars, a.altar = A.i. The person keeps a.fall and is pinned at seven points. light() → stepAltars() thins them in DRAIN game hours (HOUR = 50 s), s.beacon gives focus (beaconFlow) and strength ×1.25; at the end they live, 20 hp. sacrifice() by panel or a sword blow; bowl → takeBlood(): s.slain (+3 % each for good, up to 10), s.bloodUntil (×1.35). drainDead() half a bowl within 8 h. Children can never be laid there (offer) nor hurt (damage).
- loft.js: Grasp on logs. w.loft.l up to six, w.loft.next is the piece that works.js (pieceOf) proposes places for, w.flying the one on its way, w.piling those being laid down. joinIn() in works.js is shared with building by hand.
- Tests: altar hunger|beacon|blood|dead|child, loft lift|build|floor|drop. Pictures: thin_<role>[_bare], altar_<empty|bound|lit|end|blood>[_close], loft_<air|build>.
- Still to come, only on the user's word: more magic, dark magic, evil people.

## 9.3: blueprints, furniture, the Crimson Seal, blood, lost limbs, real windows upstairs

- blueprint.js: PLANS is the only list. A plan has either build (a function in shapes{} that puts works.js pieces by the rules of drafts()) or need (goods from the pack; thing: a key of things.js, or done()). Every plan gets its own page in the book by itself: whatever can be built must be in PLANS. s.sites=[{i,plan,x,y,z,yaw,have | parts,ids}], w.layout while it is being placed. siteGhost() is asked first by suggest() in works.js, so near a blueprint nobody has to aim. joined() and feed() are called from joinIn()/build().
- book.js: chapter Building; sketch() paints any model as an ink drawing (modelOf in blueprint.js).
- furniture.js + art/props.bin: 20 pieces of the Fantasy Props MegaKit (Quaternius, CC0), made by art-tools/convert-props.py <gltf> <out> <textures>. Stride 14 bytes. propInto(mesh,name) also works inside fixed models (garret.js).
- altar.js: s.circles (raiseCircle, addRing, RING, SEATS), slabs are ordinary altars with c=circle. s.burning counts burning people. It used to be s.beacon, which is the Gull Light. Never reuse a name in s without searching for it.
- breaking.js: q.hp of works pieces (STANDS), strikeWorks() for spells, falling trunks, fire (q.fire, q.eaten), hurtAltar, hurtSledge, blowStones. Things that only the axe or a blast could break before.
- gore.js: Gore has the same arrays as Drops, and render.js renderFluid() paints both (uAir.z = 1 is blood). w.springs are wounds that go on bleeding. Stains near the camera are drawn as pools in the same pass (poolsOf), further off as the old mesh.
- maim.js: a.maim={RA,LA,RL,LL,at,fix}. shrink() collapses the bones of the lost part in skinFor(), so it works for every layer and for the dead. newWork() and maimMind() give other work, stepMaim() sells hooks, legs and steel hands. takeLimb() is called from World.damage. Children and the Pale Magister are never touched.
- glaze.js pane() is real for every window now; loft:true marks those above the ground floor. garret.js builds what lies behind them. Windows with a hearth behind them are closed shutters (lane.js).
- haul.js lie(): extra logs always lie outwards from the head, and below the first one in first person.
- testing/parts.sh "suite part part" "suite part": builds once, runs parts side by side. testing/pics.sh sheet.jpg scenes...: pictures on one sheet. On GitHub: SUITES=1 bash testing/cloud.sh run mix <scenes> "<check>".
- New imports go after the old ones in a file: the first import decides the order of evaluation, and layout tables break if it changes.
- Pictures: high_<house>_<f|r|l|b>_<distance>_<eye>_<hour>, gore_<slash|arm|leg|head|pool>_<s>, maimed_<front|near|near2|walk>, plan_<id>_<lay|sites|half|done>, seal_<rings>_<empty|lit|full>_<high|low|top>, goods_<0..3>.

## 9.4: castle windows, own beds and chests

- stronghold.js light(): real panes, chambers behind them from garret.js (type castle). Kind 39 (M.outlook) is the view out of the castle's inner windows: sky, stars and hills in the shader, because there is rock behind them.
- household.js: s.own marks things built by the traveller, s.stores what lies in them. useful() decides whether Use opens the panel. moveStore(), sleepIn(), emptied(). Own things are saved before the 160 newest pieces of rubble (things.js keep).
- Tests: household sleep|store|break|save. Pictures: keepwin_<n>_<distance>_<hour>, inwin_<bed|library|kitchen|dining>_<hour>.
- choices.js: choicesFor(w,target,all) lists what can be done with a target, the first entry is the default. choose() runs it, or shows the list through w.hook.choose when there is more than one (choosing.js). Use held down (or O) asks for all. New kinds of action go in here, never on the screen. Tests without a hook take the first choice.
- grasp.js: h.drag drags a body by the nearest hand or foot, or a carcass. The hand falls behind when one walks.
- decay.js growthAt(): plants belong to the place (o.lay), not to the body. Moved bodies leave s.patches behind. w.barren(x,z) says where nothing grows.
- garret.js lofts are punched too: without it the glass shows the back of a wall.
- Tests: choices list|drag|growth|goods, storepage.mjs (needs dist/test.html). Pictures: bones_<lying|moved|street|drag>.

## 9.5: boulders, pickaxe, hoe, blood, the bound, pressure waves

- wilds.js: tileStones() finds the boulders of a tile once, stoneStands() says whether one stands (not on posts, in yards, before doors, against trunks). collect() puts them into space.js; foresee() looks one tile ahead every third step so that nothing halts.
- quarry.js: PICK, stones, STONEWORK, sledge.stones. hoe.js: HOE, dirt.hoe().
- shock.js: w.shocks. front(), pressure() and arrival() stand a second time in render.js (pushed()); change both. bent() shears a tree about its root. thrown() is speed from surface against mass.
- impact.js: heartOf(a) is the breast wherever it is, aimedAt(w,t) the living person a spell means. Use them in every new spell, never a.y+1.1. beginFall() handles people who are already lying down (a.fall).
- lasso.js stepTied(): a.earth counts covered points, more than four hold a person down, 24 s under the earth kill. altar.js takeOff().
- impact.js washStains(): s.wash 0..1 of a stain (rain, flood, cloth). upkeep.js chore kind 'blood', action 'mop' in work.js.
- dirt.js slide(): a wall is no way down for loose earth. Before, heaps beside a wall grew into spikes. mudLump() is the ball of the Earth spell.
- Tests: quarry, tremor, settle, heap, collect, bound, bloodwash, shock. lagmap and lagsteps only measure. Pictures: quarry_, hoe_, mop_<s>, washed_<share>, shock_<small|full|wood>_<ms>.
- Everything is tested on GitHub (cloud.sh run mix, run browser: planpage, storepage and crashlog too). On the PC only scan.sh and build.

## 9.6: Sunfall

- sunfall.js: spell 18 (SUN). throwSun → bolt with sun:true → sunfall() → w.suns. The table at the top of the file is the clock of the effect. drawSuns() is the cloud and the wall of fire, sunView() feeds the last pass: uNuke (thick air round the camera, unused, white, warmth). The drawn frames and the dome of 9.6 were removed at the user's wish. The code is sunGLSL in render.js and is used by the painted look and both pixel looks.
- explode(w,p,size,owner,dir,bare): bare leaves out the picture of the ordinary blast and keeps everything it does.
- Puff kind 6 is the sun itself.
- The look follows a video the user sent. The code is our own.
- Tests: sunfall cast|land|people|cost. Pictures: sun_<hold|fly|ms>[_first], seen from the meadow east of the mill.

## 9.7: Matter without limits

- matter.js: no MOST any more. lumpSize(), waterSize(), orbAt() hang large balls farther off. Earth: c.reach widens where the hole is at DEEPEST, never within reach of the traveller's feet. Water: above HELD drops the existing ones grow (Drops.swell). Held drops do not age. Focus runs to zero but only Air and Nature end with it.
- Tests: matter growearth|growwater|dry. Pictures: matter_<earth|water>_<seconds>.
- dust.js: w.surges, the dusty air of every explosion (surge(), dustView()); sunGLSL marches through it in nine steps. The user wants exactly this fine air (his video 0:24-0:27): no dome, no thick clouds.
- ponds.js: lows{} in places.js is how far each still water has sunk; sip() takes from the true volume of its basin; Flood.relevel(), Drops.pools and the water meshes (mesh.sink) follow. Saved as s.lows.

## 9.8: finite rivers and dry beds

- places.js: waterFull() is the water when all is full (still: its key in lows, share: less towards the river mouth), waterAt() what stands there now. ponds.js: basins, sip(), stepPonds(). **s.drought 0..1 is made for the seasons**: it sinks river, beck, lake and pond by that share of their depth.
- terrain.js bedAt(): every corner of the land carries its depth under the full level in the free slot (aInfo.y). render.js bedOf() paints what lies dry: wet silt, stones, cracked mud. uLow is lake, river, beck, pond.
- Tests: matter river|drought. Pictures: drought_<0..1>_<river|bed|lake|beck|mouth>.
- fish.js: water{} is the list of animals (form, coat, fins, habits), fishMesh(kind,near), fishPose(kind,b,t) on a spine of seven joints. Built at most 1.5 m long (unit()) and enlarged by the pose, because the body shader expects the size of a person. aquatic.js: haunts of 22 m, shoals, swim(), stunWater(), shotIntoWater(), takeFish(). The old trout of fauna.js is not woken any more.
- Tests: aquatic live|keep|flee|hunt|dry|blast|catch|cost. Pictures: swim_<kind>[_far] (studio), under_<kind>_<s>_<above|below>.

## 9.9: under water, waves, smoother explosions

- dive.js: p.sunk is how far one is below the usual place at the surface, p.breath 0..1. deepView() gives the shaders uDeep; web() and inWater() in sunGLSL paint light, haze and the net of light. seabed.js grows the floor in tiles of 10 m, sunken.js holds the places (s.found, s.emptied).
- waves.js: waves only move the sheets of standing water and whoever swims there. **flood.js flow() and drops.js stay untouched** (the user's order). The same lines stand in waterVS and in kind 30 of render.js: change all three together. RINGS (waterpaint.js) is the ring of an explosion.
- A sunken lake: waterFull() gives stream cells inside the lake or river to them; Flood.join() hands water that has run into a sunken lake to sip(); levelOf() keeps the water of a fall a thin sheet.
- Explosions: blowWalls() strikes the nearest hurt house at once, the others through w.waitingWalls, one a step. game.js stops catching up after 17 ms, so time slows for a moment instead of the picture. physics.contacts() gathers walls once for each body. space.path() uses a heap and remembers free cells for two seconds.
- **Villagers always think at the full beat, however far away.** A slower beat far off was tried and taken out: it broke `law theft` (checks of w.number never fell due), and the user does not want it.
- Tests: waves open|ring|ride, matter refill, dive down|air|places|chest|solid|cost, blastlag sun|ball. Pictures: waves_<beach|lake|sea>_<calm|storm|ring>_<s>, refill_<m>_<s>_<in|out>, deep_…, sunken_<id>_<deg>[_night].

### 9.9.1: houses break at the moment of impact

- 9.9 let an unprepared house wait up to 2.2 s for the second thread: on the phone nothing seemed to break. Now blowWalls() strikes in the step of the impact (budget 5 ms, WAIT .25 s at most), and foreseeWalls() has houses prepared while the player aims and while the ball flies.
- Only wreckage that moves counts against the 120 pieces (scraps()); w.heavy no longer lowers any limit of wreckage.
- waveOf(): beyond the crater of a large blast the wave tears off single cells.
- **testing/second.js plays the second core. Whatever uses the workshop thread must be tested with it** (breaks ball|sun|often|cast, blastlag).

## 10.0: four cores, rubble in heaps, start screen that prepares, fire

- Cores: 1 the game; 2 workshop.js (people, animals, furniture pieces); 3 millwork.js as **mill** (wreckage); 4 the same script as **cutter** (cutPlan of shards.js). build.mjs bundles millwork.js and puts it into the page as `__MILL__`. No SharedArrayBuffer: the single HTML file cannot switch on what it needs.
- mill.js runs the solver of physics.js over there, LEAD (5) steps ahead. millhand.js: take() before the local solver, give() after it, tell() for blows. b.mill is the number over there. A changed speed goes over as a kick, a changed place brings the body home. LATE steps of silence: all comes home (`deaf`) until something is heard again. Only zone 0, not in water, not held.
- rubble.js: heaps of resting rubble. A mesh with `rows` is drawn with the BATCH program and a matrix in every corner, so the picture is the same. Test: scenes ruin_<house>_<ball|sun>_<s over 5> compare both ways pixel by pixel.
- blowWalls(): only the house that is struck may be cut on the main core (after WAIT), the others wait up to PATIENCE for the cutter.
- prepare.js: start screen. ready = journey, shaders (Renderer.warm) and one look all round; after that the 12 nearest houses (all 52 would take 330 MB) and furniture. Off in test builds. testing/ready.mjs checks the real page.
- erupt.js: dust, clods and stones for Blast and Sunfall alike. The mushroom cloud belongs to Sunfall alone (the user's order).
- smoke.js: smoke (w.reek) and embers (w.embers) fed by every blaze() that is drawn (w.hearths). vent says how much smoke is seen. Puff kind 7 in puffFS. The user's model is the video fbb3e81f-1000458008.mp4.
- Tests: mill same|late|hands|furniture, breaks ball|sun|often|cast|rain|plans, smoke open|roof|cost, blastlag (tells the worst step). Pictures: ruin_…, fire_<camp|grass|crate|house|inside|tree|great|hearth|torch>_<hour>_<s>.
- water.js wet(): every sheet of water needs mesh.vapor, or the solid pass draws it black (that was the bug of all lakes outside the Vale until 9.9.1). Test: waves sheets. r.tarn dries the bed of a sunk hill lake.
- atlas.js: the wide map is composed from pieces of art/book/map.webp (BOX, HOUSES: x, y, half sizes in a copy 1100 wide). frame() has deep and TILT; at() is the only way from land to page. Pictures: chart_<how far walked>.
- render.js begin(): the golden air of Mothlight Wood fades from 6.5 to 13 m above the ground (r.groundAt).
- graveyard.js seekAhead(): burial fields are looked for ahead, .35 ms a step.

## 10.1: a fourth style, shaders

- Style `saga` (sagaFS in render.js): a last pass at full size. Blocks of 4 (sky 8 by 4), 2 and 1 points by distance (15 m, 5.2 m); the sky is painted by brightness alone in slate, sea green, sand, cream. After the user's reference picture (29190e05-image.jpg).
- moods.js: shaders. mood() runs in finishFS, pixelFS and sagaFS before the last colours; uMood is the number in MOODS. opts.shader, never changed by the game itself. Pictures for the book are taken without any.
- Alpha of the scene is the distance (sqrt, 40 m). Opaque land ends at 39.7, only the sky is 40: test for the sky with > 39.85.
- Tests: testing/looks.mjs. Pictures: look_<painted|pixel|retro|saga>_<shader>_<vista|town|night|wood|farm|storm|castle>.

## 11.0: the whole body fights

- fight.js: every blow, stance, throw and palm as key moments of the whole body (acts). stage(name,u) gives a row as moves.js plus hands, blade, spin and go (metres travelled). Curves are monotone cubics. motion.js takes it when a.fight is set (F); rival() lends the same blows to guards, soldiers and bandits.
- p.swing={act,born,length,struck,face,near,k} for blows, p.deed the same for stances (aim, gather, call). blade.js begin() finds the foe and the length of the step, stepAct() turns and moves the body, stepBlade() sweeps the true steel (wayfarer.js steelOf: the pose as it is drawn) through bodies and beasts. Whoever is not touched is not hurt. duel.js land() takes the point, direction and speed.
- poise.js: a.poise 0..100, a.reel. Reeling foes sway (clip:stagger); the next blow near them is `finish`, throwOff() sends them off the blade.
- hurl.js: w.hurled, the thrown sword. Flight with weight and air, end over end, turns chosen so that the point arrives first (only then it sticks). callBack(): force with a limit, climbs over what stands between, cuts on its way, caught() gives its momentum to the body. While it is away the hand is empty (a.unarmed).
- wisp.js: tool 19, Pale hand. palmR, palmL, palms; held: gather, then loose, open() is the ring.
- strikefx.js: flash(), dust(), drawStrikes(). w.kick is a short pull at the edges of the picture. marks.js: shields over foes and numbers (opts.marks).
- Halts: light .075, heavy .13, last blow .15, finish .2. A blow can be left for a roll or a guard before it goes out and after it has landed (combat.js loose()).
- Tests: fight poses|contact|chain|poise|parry|throw|recall|stone|palms|orb|cost. Pictures: strip_<chain|over|rise|slash|thrust|finish|throw|recall|palms|orb>_<side|front|back|high|play>[_night], twelve moments each.

## 11.1: recorded gaits, carried steel, blows by the stick, arms in first person

- The engine has its own skeleton, clips and shaders (three.js gives only maths and the camera), so there is no AnimationMixer. gait.js does what one would do with it: crossfades by speed, a blend space of directions, masks for arms that hold something, small additions on top.
- art/gaits.bin comes from convert-gaits.mjs (sources in assets-source/cmu and assets-source/100style, credits in art/MOVES-LICENSE.txt and Settings). Strides are cut out at footfalls, averaged, mirrored and closed. A new movement: put its BVH there, add a line to `want`. `'once'` cuts a single deed and keeps how far it goes (path).
- gait.js: travel() is the pose, hold() where fist and blade are (az, el), tucked() the roll, DODGES and covered() the way of a dodge. going.js: stepGait(), the state (p.walkYaw is where the body faces and never jumps, p.going, p.ready, p.pivot, p.heft, p.stepLength). Only the traveller uses them; all others go as before (moves.js).
- Steel in the hand is an item with `fist`: animatedPose() ties it to the hand through every change. limbs() turns arms without twisting them.
- steer.js: bladeWay() is the direction of the stick for sword and axe (MELEE.dead is the dead zone), facing() does something as if looking that way. Locked once the blow is on its way (blade.js stepAct). Never for bow, spells, thrown steel; not in first person.
- First person: eyearms.js (keys of every blow and gesture, weight, transitions, drawArms), eyehands.js (what is shown when, the light in the palm). The sleeves are the body's own mesh with everything but the arms folded away. w.eyePalm: where the casting palm is in the world. Damage comes from the body in the world, never from here.
- wayfarer.js `blank` must name every field that bodySubject() may set: figureOf() keeps its body, and `unarmed` stayed true for ever after the first throw (the lost sword of 11.0).
- Tests: gaits (leaps, sliding feet, fist to hilt, point above ground), again, steer. Quick look without a browser: testing/sticks.js with sticks.py. Pictures: strip_<idle|walk|jog|run|turn|about|start|stop|roll|rollside|hop|dash|left|right|back|guard|pivot|cast2..cast18>_<side|back|play|eye>.

## 11.2: his own build, a new sword, the way home

- gait.js own(): fits recordings to the traveller's build (track of the feet, elbows out, lean). hold(): while going, the sword arm hangs from the shoulder with a constant bend (REACH); only stances have places in the body's space. Pinning the hand to the hips made the elbow flap.
- swords.js: swordOf(tier), scabbardOf(). FIST is where the hand closes, for every sword. Guards and soldiers keep the old prop('sword').
- hurl.js plough(): what the returning sword breaks (trees, isRock, houses through breach(), works, stonework); loose things in meet(). What cannot be broken makes it climb (q.hard). swing.push is the direction of the shove in the catch (act grab); act call has reach:1, only the right hand opens.
- strikefx.js embers(): all fx of kind 'hit'. No solid bits any more.
- world.equip(0) with the sword already chosen draws or sheathes; nothing else does. The axe is still drawn by striking.
- Tests: plough. Pictures: swords_<whole|hilt>.

## 11.3: polished steel

- steelwork.js: the traveller's sword and scabbard with textures (art/blade.bin, steel-a.webp, steel-b.webp from art-tools/convert-sword.py) and their own shader (WebGL 2). A mesh with `steel` is left out of the ordinary passes (renderSet, renderStatic) and drawn by renderSteel(); its colours are uv and tier. Without WebGL 2 `mesh.plain` (swords.js) is drawn. Icons use plain too.
- gait.js lively(): rotations and rise of a recording carried on from their own mean.
- The PC's graphics driver sometimes refuses WebGL for a while (Direct3D 11). testing/steelgl.mjs draws the swords without the game, in software.

## 12.0 (branch lush-greenery): a second way to grow grass and leaves

- greens.js: `green.leaves` and `green.grass`, chosen by the player in Settings (opts.grass, opts.leaves: 'lush' or 'classic'), each by itself. Classic is untouched code. Changing a choice raises green.rev; meadow tiles, far fields, far woods, garden patches and the album of tree portraits are then made anew.
- greenSheet() paints one sheet, brightness only: broad leaves, small leaves, three stands of blades and wheat. greenLevels() makes its smaller pictures by hand, so that as much stays covered as in the large one; without that trees go bald with distance. Look at it with testing/sheetview.mjs.
- The sheet sits on texture unit 13; 11 and 12 belong to the polished steel.
- Materials frond:40 (aInfo.yz is the place on the sheet) and tuft:41 (aInfo.z = 4*stand + 2*up + side, aInfo.y = how far it bends). `through` in the vertex shader is sun shining through leaves and blades. In the grove both are treated as 18 and 19.
- cluster(), spray() and the random numbers they use stay in step with the old way, so every bough stands where it stood. mesh.shade is what throws the shadow: always the plain crown, never the cards, because the shadow pass has no cut-outs.
- Pines stay the old ones (12.0.1, the owner disliked the new). Light on grass and leaves is matched to the classic look: compare see_ and old-see_ pictures after any change.
- testing/greens.js compares sizes and numbers of both ways. Pictures: any scene, and old-<scene> for the grass and leaves from before; see_<x>_<y>_<z>_<to x>_<y>_<z>_<hour>_<fov> looks from anywhere to anywhere.
- This PC has 6 GB of memory: two browsers side by side crash. testing/some.sh takes several pictures in one browser.
- 12.0.3: sward() gives every tuft its own small square (no holes); far.js ring 5 carries the meadow to 72 m; under it the land takes the colour of the grass (turf in the vertex shader).
- Wall plans (shards.js) show up in lagcause only because it measures before the helper thread has started; in the real game they are made there.
- testing/lagcause.mjs <place> measures at the owner's settings. 2026-12-31: on their phone old and new greenery gave the same 44 fps although the new one costs up to twice the pixels, so the script is the brake there (steps 5.8 + drawing 10.7 ms of 16.7). Largest parts: the cape, villagers, new land while running, and 400 to 600 draw calls. Nothing may be changed for speed before the owner agrees.

## 12.1: three things made faster, nothing changed to look at

- arena.js: single pieces that stand still (land, meadow, distance; model is the identity) lie side by side in shared stores and go out with one multiDraw order per store, level, fog and tint. Every piece keeps its own life, so digging, felling and fire need nothing special. r.apart=true draws the old way. testing/together.mjs compares the two point by point (single points at equal depth differ, below 0.1 %). Orders 454 to 207 at the farm, script of the picture about a quarter less.
- cloth.js: the same sums with boxes round the capsules, walls out of reach left out and neighbours worked out once. testing/capesame.js holds it against cloth-before.js: every number must be equal, to the last bit.
- spare.js: all kinds of land share one purse per picture (PURSE), slice() runs a generator for some milliseconds. meadow.js tileWork() is one; finer tiles are made in slices while the old one stands, changed ground (dug, burnt) in one go. testing/sowing.js: no holes, same tiles. testing/bursts.js measures.

## 12.2: hands on what stands in the way

- shoving.js, no button: stepShoving() runs in world.move(). person(), door()/gate(), thing() look for what is ahead (rays from both shoulders, chest downwards) and return spots for the palms; the hand on that side takes it, both when it is wide and heavy (9 kg and more), never the one with drawn steel. Kept in the walker's own frame in p.touch.hands (0 right, 1 left), faded with k. palmsOf(w) gives them to the pictures.
- motion.js `touch`: torso twist and lean, arm led to the palm, hand flat on the surface. eyehands.js: the same palms in the space of the eye; low things keep the hand near the picture's lower edge.
- Force is that of a man: 235 N at a walk, 390 N at a run; what needs more is only leant on (shoveDrag slows him). From 12 kg the chest no longer knocks over what the hands hold (physics.js shoulder()). People step aside (space.move), sway (gust) or reel at a run; no harm, no crime. Enemies, sitters, sleepers and the bound are left out.
- setUpright(): choice "Set upright" for fallen furniture (standing set), stepRighting() turns it with both hands on it.
- Tests: shoving side|steel|things|people|doors|upright. Pictures: shove_<door|crate|barrel|stool|table|man|counter>_<left|right|mid>_<side|play|eye>[_run][_steel], twelve moments each.
- gravedigger fails about once in ten runs ("the body still shows"): an arm lies on the edge of the pit. Not from the pushing, which never acts there (checked).

## 12.3: sitting, and washing on the line

- sitting.js: SEATS says what can be sat on and how high; sitOn() from the choices list ("Sit down"), p.seated while it lasts, stepSitting() takes the place of move(). Any step, jump, blow or Use gets him up; what is pulled away or burns lets him stand. The pose is the villagers' own (actions seating, rest, stand).
- washline.js: LINES are level, open places away from roads, fields and bushes. Every piece is a Sheet (cloth.js). bodies() gives everybody near by as capsules; clothAhead() lets the hand hold the cloth aside. Untouched pieces are worked out every second picture at an easy pace: about .3 ms.
- Tests: sitting seats|washing. Pictures: sit_<kind>_<side|play|eye>, wash_<0|1|2>_<side|play|eye>.
- bookpage on GitHub: the second painting may not finish there. It is painted in portions of 26 ms per picture, and a picture takes seconds without a graphics chip. The owner confirmed on 2027-01-01 that painting works on the phone; painttwice.mjs checks it too.
- Anything that adds boxes to the town belongs in load(), not in a first drawing: a new revision rebuilds the collision grid (moves failed because of it).

## 12.4: what an arm can do, and a seat for the button

- motion.js, the hand: fistHand() lets the hilt lie aslant in the palm (SLANT), eased() keeps 48 to 112 degrees between forearm and blade, so the wrist never bends more than about 30. pressed() lays a palm on something by bending the wrist back (BACK), rolled() gives the forearm half of the hand's turn. The way from hanging to pushing is blended as seen from the forearm; the elbow is led as a place, not as a direction. The palm never comes nearer than .34 m to the shoulder, which at a run leans ahead of the hips.
- shoving.js: palms stay in front of their own shoulder and look ahead to within .55; they no longer follow a person round who slips past.
- sitting.js: also carved chairs, box seats, pews and every bench (form, low tables, by their size). seatNear() offers a free seat right before him when nothing else is meant; wayOut() finds where to stand again; at a table one faces it. The button says "Sit": a tap sits, held down it shows the rest (Take, Push away).
- Tests: wrists push|steel (limits for elbow, palm and wrist), everyseat <part>/<of>, sitting seats. testing/beside.sh runs several checks side by side. Pictures: _near at the end of a strip_ or shove_ looks at the hand from close by.

## 12.5: Stormbrand, the worthy, painted icons, a wheel in groups

- The enchanted sword is tier 3 (STORMBLADE in swords.js). stormSword(true) goes to the steel shader, where the colour means x across the blade, the stuff and 3: enchanted() in steelwork.js paints it. brand.js: arcsOf() is the golden lightning in the space of the sword, drawBrand() for the world, eyeBrand() for one's own eyes, thunderHit(), skyBolt(), drawSwing(). Look to copy: reference/enchanted-sword-2027-01-01.mp4.
- hurl.js: a thrown sword stays where it is, whatever the distance or country, until callBack(); q.tier says which one it is, swordAway(w) whether the one in use is out. Saved as s.thrown (keepThrown). takeUp() by hand with Use. The enchanted one never lies: it plants itself.
- worthy.js: stepWorthy() calls people to it, marvelMind() is what they do; worthy() decides (nature .77 and more, or priest or healer, no case ever, no guard, no king). a.marvel and a.touch are not enumerable, so they never get into a saved game. touch.grip lets both hands close round something (motion.js).
- shops.js: armoury(s) is what one owns of each kind, s.arms what is in use, useArms() changes it. giveAll() is the cheat "All items". Nothing in the bag has a limit any more; shoulder and sledge still do.
- painted.js: art/icons.webp, 10 x 8 cells, made with the owner's Codex (prompts and sheets in E:/ClaudeData/work/icons125). art(name) for buttons, paintInto() for canvases; cloth is dyed there. Things without a cell are still drawn from their models.
- wheel.js: GROUPS. Buttons of a group have data-spell and data-sub.
- Tests: brand stay|strike|crowd|bag|cost; wheel, bowtouch and bagpage now run with the phone pages. Pictures: brand_<stand|hand|swing|throw|crowd|lift>_<near|side|play|eye>[_night].

## 12.6: Ascendant, one worthy person

- ascend.js, tool 20: a hero's powers after reference/fight-powers-2027-01-01.mp4. p.broom={sky:true} is the flight, so the camera and all that asks for p.broom knows it; skyFly() moves, skyAct() says which pose (fight.js, all acts beginning with sky), a.sky tilts the body. skyHit() chooses: fists under 4.4 m, diving strike above 16 m/s, else palm shots; held attack is skycharge, then skybeam (stepSky). blink() leaves p.glide for the camera, p.unseen and p.untouched.
- w.sky holds everything that is only looked at ({kind,born,life}), w.comets the shots, w.beam the beam. Ribbon kinds 13 to 17 and puff kind 10 (soft white vapour) belong to it. drawAura() runs in drawTraveller with the bones as drawn.
- liftUp()/carry()/setDown(): somebody in his arms (a.lifted, a.abed='sky').
- worthy.js: theWorthy(s) is one single person (s.worthy), the best heart without any case; another one when that one dies or does wrong. People hear the sword from 70 m and leave their work.
- A new game has no bow (s.bowless): page checks that want one have to buy it first.
- Tests: ascend <part>, brand notice. Pictures: hero_<leap|hover|race|blink|shots|fists|star|beam|shatter|skid|slam|carry>_<play|side>.

## 12.7: a society that looks after itself

- offices.js: nobody's place stays empty. s.vacant[id] goes empty, go, learn (the king: council, speak, crown). appoint() gives role, trade, home; b.was keeps what he was and b.self the face (faceKey in body.js). Who comes back from the dead gets the place again (giveBack). Shops ask keeperOf(o), never o.id.
- homeward.js: toHall() is the only way to send somebody to the throne; the path finder looks at 960 cells and gives up at castle walls, crags and long detours. Long ways need way points (offices CLIMB for the Glass School, classes gate and doors).
- hospital.js (house, things), ward.js (a.patient, a.visit, a.bier): severe wounds under 62, the stretcher under 36. a.ward belongs to the Pale Magister's shield: never use that name.
- rite.js: s.rite, a.rite (body belongs to the rite: no funeral, drawn there), a.riter. Two to four mages; then offices.js waits.
- academy.js (buildings, in hall measures), classes.js (timetable lessonOf, a.class, a.gift, a.schooling, callingOf for kin.comeOfAge). Boarders have town 'school'.
- places.js: inSchool and inWard level the ground; schoolPaved and cleared keep grass, bushes and boulders off.
- Tests: offices, ward, classes <part>. Pictures: office_, ward_, bier_side, rite_side, alder_<out|gate|back|court|hall|magic|letters|sword|bow>. Hold s.clock in tests; setHour backwards is a whole day later, and children grow up.

## 12.8: air, wind, one map, a film without buttons, fewer people where there are too many

- mist.js: the fog. On WebGL 2 with a second picture (High, Fine, every pixel style, every shader) depth is a texture; marchFS walks from the eye to what is seen at a quarter of the size, layFS lays it over along the edges of depth. Sun and shade come from the wide shadow map. `clearAir` (uClear) switches the old tint by distance off in frag and cardFS; Light and Low in the painted style have no second picture and keep the old one. Drawn after the sky and before water, glass, fire and smoke. Mothlight Wood keeps its own golden air (uGrove). mistOf(w) says how thick, how high, how blue.
- The picture without its depth (`over`) is a framebuffer of its own: a texture must not be read while it is attached.
- wind.js: w.air.wind (0 to 1.6), windYaw, blown. Uniforms uWind and uSwing; a mesh with `sway` (tree crowns, and what throws their shadow) bends as a whole. leaffall.js: up to 170 leaves from real crowns, one live mesh.
- atlas.js: one map. ink(canvas,s,f,part) draws the whole sheet or a piece of it at any fineness; book.js sharpen() does so for what is in sight once the lens rests. f.spot(x,z) is the only way from the world to the sheet (inside the painting heights count), f.from back. Houses, villages, building sites, ruins, fields and the traveller's own cabins are in `sign`, so the sheet is made anew when one changes. art/book/map.webp is 4096 wide (Real-ESRGAN general x4v3 on the first painting, mixed with its grain).
- recorder.js: a page cannot learn that the phone records its screen. The recorder films the canvas and the sound, never the HTML over it. Menus pause the film. In claude.ai saving needs the capability `downloads`.
- population.js: w.strain is set only by game.js (too slow for 16 s, and the script is the reason). mayGo() is the list of who must stay. passAway, law plots and raids do the rest; s.calm stops births and newcomers for two days. Tests never have strain, so nothing changes there.
- mending.js ownersOf(): the owner comes first; rubble goes before walls come back. upkeep.js wreck(): strewn pieces near houses are cleared off the roads too.
- Saga: opts.saga first|sky|clear (moods.js SAGAS, uSaga).
- Tests: population <part>, clearing <part>, windy, recorder, mapshot. Pictures: windy_<calm|gust>_…, raid_side, look_<sagasky|sagaclear>_….
