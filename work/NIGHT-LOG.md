# Night log, 26 December 2026

What was done after the user went to sleep.

- 4.3 finished, tested and saved (outputs/Vesperfall-III-4.3.html): lake, falls, farm, mill, watchtower, cabin, furnished Saltmere houses, swinging doors, new water, 27 kinds of animals, five stages of decay, true debris, held items never break, new trees, bushes and flowers, seven new residents.
- 4.4 work: buildings break. Axe, sword, thrown weight, Gale and fire open holes you can see and walk through; enough damage or fire brings a house down to a ruin with its chimney standing; people repair it after some days; ruins are saved. Capped wreckage so a collapse cannot exhaust memory.
- Castle interior: vaulted throne hall (stained glass, feast tables, thrones, torches), kitchen, guardroom with cells, library, king's chamber; big double gate that opens by pushing. Fixed: candle flames floating away from grouped candles (old graphics driver bug), portcullis hanging loose.
- 4.4 built and checked: linked sword blows (cut, back-hand, overhead), sprint thrust, guard shove, enemies that block, shields and helmets knocked off as objects; piles of wreckage always come to rest.
- Lightning spell (Storm): leaps between enemies, further in rain, through water.
- Frosthold: mountain snow village above the castle (inn, forge, two homes, goat pen, rune stone, great fire, falling snow, snowy pines, 4 people, path + Travel point).
- 4.5 released: Hrim, the white bear boss, with lair, quest from Nils, three attacks, wolves, and the Hrimfang sword from Torvald. All 20 suites, phone and desktop checks pass.
- Fixed: the phone's travel list ran off the screen after Frosthold was added; Frosthold is on the map.
- 4.6 released: trees catch fire, burn from the bottom up, fall, and can pass fire on; rain stops it. All 21 suites pass (collapse test needs a quiet CPU), 9 phone checks and both release checks pass.

- 26 December, evening: 4.7, people: tailored clothes from one layer, sloped shoulders, open hands, hair strands and curls, calmer faces. The grass fire check in testing/things.js had failed since burning trees came in; it now waits for the fire to end.
- 4.8 released: Newhollow (settlers raise four houses in ten steps each), real glass windows, travel list fits every phone size.
- 4.9 released: families, births, children who grow into trades, bodies found only by sight, burials with mourners, burial grounds. 51 suites, 9 phone and 2 release checks pass.

# Night log, 27 December 2026 (user asleep: keep improving, adding, checking)
Plan: 5.0 school release, better fire (user: "looks 2d ugly"), animations (user: "still not good"), then more. Codex may be used for images if needed.
- 5.0 released: the Glass School, Frost, The Broken Glass story with the Pale Magister. All suites, 9 phone and 2 release checks pass.
- Fire rebuilt: ray-marched flames with depth, own shader program (no cost elsewhere), soft smoke, firelight at night. This PC's DirectX driver crashes pages at random (also oldest builds); look.mjs restarts by itself.
- Movement: 40 professional CC0 clips (Quaternius UAL 1+2) now drive walking, running, rolling, swimming, talking, casting and sword fights.
- 5.2: Nerith the sea serpent (boss at Saltmere's pier, quest from Odessa, pearl reward), Milky Way, falling stars.
- 5.2 released: all 60 suites, 9 phone and 2 release checks pass.
- 5.3 released: four-beat walks and real gallops for animals, feet stay planted. Phone and release checks pass.
- 5.3.1 released: trees catch fire smoothly (user saw a glitch on their phone): steady clock and seed per flame, fire climbs in place, flames wrap the crown. New check testing/steady.mjs.
- 5.4 released: the flying broom, from the user's first reference clip (mount, race, bank, dive, skim, roll, dismount; violet wake; its own camera). 65 suites, 10 phone and 2 release checks pass.
- 5.5 released: new pixel style, spell wheel.
- 5.6 released: hollow mountains inside the country removed (they flickered from the broom), solid range round the border, tree portraits and new land for the view from the sky, haze that thins with height, explosions and the Blast spell. 66 suites, 10 phone, 3 wheel and 2 release checks pass.
- 5.7 released: first person on the broom. User on 5.6 explosions: not good at all, wants them like Just Cause 3 (clip sent).
- 5.8 released: explosions rebuilt after the user's Just Cause 3 clip (lobed clouds, trails, later bursts, long smoke). 67 suites, 10 phone, 3 wheel, 2 release checks pass.
- 5.9 test build sent: held spells (fire stream, lightning rope, charged Blast, Mortis), two pixel styles, layered moving sky. The user decides on the sky; to undo it, take skyFS, lightWay and the sun code in begin() back from 5.8.
- 6.0 test build sent: Raise (thrall, restless, true life; people, animals, graves), digging out of the grave, held spells only tremble, far trees in Mothlight Wood share the orange haze (the light itself unchanged: the user loves it). 76 suites, 10 phone, 3 wheel, 2 release checks pass. Sky verdict still open.
