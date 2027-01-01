# Vesperfall III · The Timber Oath

An original single-player WebGL RPG. Runtime assets, shaders, character rigs, sound and the sky texture are bundled in a standalone HTML file.

Version 3.9 opens on the living forest. Press P, or use Settings, to switch between painted and pixel art. **Forest walk** starts the side-tracking walk. **Village life** runs the worker scenes in a separate simulation. **Enter the Vale** starts the horseback route. Existing version 3 browser saves remain compatible.

## Run

Open outputs/Vesperfall-III.html in a browser with WebGL enabled. See the field guide for controls and story paths. No server is needed.

## Build

From the extracted source root, use Node.js 22 or newer with npm.

```sh
npm ci
npm run build
npm test
npm run test:motion
npm run test:inn
npm run test:logs
npm run test:mount
npm run test:spade
npm run test:cloth
npm run test:arts
npm run test:budget
npm run test:deep
npm run test:combat
npm run test:people
npm run test:life
npm run test:port
npm run test:floating
npm run test:moves
npm run test:sky
```

The build writes outputs/Vesperfall-III.html. The tests check travel, tool contact, independent NPC jobs, timber impacts, injuries, witnesses, quests, mid-action saves and two complete rounds of inn service. The motion audit measures hand reach across the rig. Additional checks cover log piles, the spade on a slope and hoof contact at different speeds. The rendering budget check counts triangles and shadow casters in the forest, village and inn. The optional browser checks expect Google Chrome and playwright-core. You may set BROWSER to another installed Playwright Chromium channel.

```sh
npm run test:touch
npm run test:release
```

### Preview

With Chrome and FFmpeg installed, run `npm run preview` to render the Mothlight Wood gameplay reel using fixed simulation steps and the same procedural sound engine. Frame files go in work/v3/captures. The script can resume an interrupted export. The game build and resolution determine the frame cache directory. The earlier horseback route is available via `npm run preview:vale`. The preview hides the HUD, follows selected gameplay cameras and speeds up the complete construction sequence.

## Source map

- work/v3/game.js coordinates the game loop, UI, storage and live activity cameras.
- shell.html, style.css, glyphs.js, input.js and pages.js implement the title, HUD, touch input, menus and travel.
- world.js, space.js and timber.js implement the player, collisions, navigation, tool wear, projectiles, ground impacts, hinges and contact impulses.
- equipment.js and arcana.js define the four spells, focus costs, gust simulation, soil repair and persistent flower beds.
- citizens.js owns work priorities, meals, healing and witness reactions. story.js supplies branching decisions and journal objectives.
- sculpt.js shapes people from distance fields.
- body.js, motion.js, wayfarer.js, beasts.js, mount.js, rider.js and props.js build and animate original 3D people, creatures, hands and equipment.
- terrain.js, meadow.js, wilds.js, peaks.js and layout.js generate the landscape, broadleaf wood, flowers, insects, trees and settlement layouts.
- buildings.js, gables.js and rooms.js share the architecture, hoist, detailed interiors, walkable floors and furniture colliders.
- impact.js handles localised injuries, the Verlet joint constraints, cut geometry, persistent falls and blood marks.
- mesh.js and render.js assemble WebGL buffers, shader programs, the bone palette, instanced drawing and shadows. view.js assembles the world and activity cameras.
- combat.js handles blocking, parries, dodges, hit pauses and camera shake.
- deep.js builds the torch-lit nave, inner gate and their collision tables. skylands.js, skywatch.js and dragon.js cover Cloudrest and Rhyl.
- sound.js generates wind, music and effects with Web Audio.
- testing contains Node simulation checks, browser walkthroughs, scene inspection and preview capture.

## Credits and limitations

Three.js provides vector, matrix and camera math. See the included MIT license. esbuild and playwright-core are development tools. The renderer and game logic are local project code. The painted sky texture is original generated artwork from this project. The supplied clips served as visual references. The package contains original game assets.

The game is a prototype. The simulation uses named agents and finite tasks, real geometry with procedural joint poses, and an approximate timber contact solver. The simulation is bounded. Browser checks exercise a mobile viewport and synthetic touch input. Performance on a physical phone depends on its browser, graphics hardware and thermal limits.
