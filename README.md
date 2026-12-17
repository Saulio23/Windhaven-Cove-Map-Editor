# WHC World Editor 0.1

Standalone browser-based map editor prototype for Windhaven Cove. Open `index.html` in a modern browser or serve this folder from a local/static web server.

## Included in this prototype
- Separate editor application (not embedded in the main game).
- 16x16 map grid, with the current farm dimensions preloaded (56x44).
- Five placeholder terrain choices for the farm milestone: grass, dirt/mud, natural stone, shallow freshwater and deep freshwater.
- Paint, erase, brush size, map resize, spawn marker, zoom and grid toggle.
- Debug view using the v0.5 solid-tile flags and grid convention.
- Save/open editable `.whc-project.json` files.
- Export a JavaScript area definition using the existing v0.5 `AREA_DEFS` / `ops` format.

## Existing v0.5 map format (inspected)
The main game loads `maps.js` before `game.js`. `maps.js` declares `START_AREA` and `AREA_DEFS`. Each area definition includes `name`, `w`, `h`, `seed`, `base`, `spawn`, `ops`, `exits`, and `objects` (some optional). `game.js` `buildArea()` converts `base` plus ordered operations into a `Uint8Array` of tile IDs. Existing operations are `fill`, `ellipse`, and `border`. Exits are edge arrays or door objects. Objects are separate placement definitions, including fixed objects and seeded `scatter` instructions.

The editor export uses `base: 'grass'` and ordered one-row `fill` operations for non-grass cells. This is valid for the current `buildArea()` parser and avoids introducing a new map representation. Exits and objects are currently empty; editor tools for them are not part of 0.1.

## Integrating an exported area into v0.5
For a safe first test, do not overwrite an existing area. In the main game's `maps.js`, add the exported property (for example `farm_test: { ... }`) inside the existing `AREA_DEFS` object, before its closing `};`. Then the game needs to rebuild its runtime `AREAS` from `AREA_DEFS` after the new definition is present. In the current v0.5 startup this is done by `resetAreas()`, which runs immediately after the map definitions are read. If you add the area directly to `maps.js` before starting the game, the existing `resetAreas()` will build it automatically. To make it the starting area, change `START_AREA` to its ID; otherwise the existing area remains the start and the new one can be reached once an exit is defined.

For a later, cleaner integration, we can add a separate `maps_custom.js` loaded after `maps.js` and before `game.js`, and merge its exported area definitions into `AREA_DEFS` before `resetAreas()` runs. That is a small main-game code change; the underlying `buildArea()` map system does not need to be replaced.

## Important prototype limitations
- Artwork is placeholder colour blocks, not final pixel art.
- This version edits terrain only. It does not yet create exits, doors, objects, fences, buildings, farming states, autotile transitions or full object collision boxes.
- Debug mode currently shows tile boundaries and solid-tile overlays. The game's existing object and exit collision overlays will be added when those map elements are supported in the editor.
- Current v0.5 `SOLID_TILE` flags mark both shallow and deep water as solid. This differs from the planned design where shallow water is walkable; that gameplay change must be implemented and tested in the main game separately. This prototype intentionally mirrors v0.5 for compatibility.
- The export is an area-definition snippet, not a replacement `maps.js` file.


## View navigation update (0.1.1)
- Added a dedicated **Pan / Move** tool. Dragging the canvas while this tool is selected moves the view and never changes tiles.
- Desktop users can also hold **Space** and drag, or use the middle/right mouse button to pan.
- The canvas shows grab/grabbing cursors when panning.
