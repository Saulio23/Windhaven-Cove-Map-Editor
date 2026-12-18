# WHC World Editor 0.3

Standalone browser-based map editor prototype for Windhaven Cove. Open `editor/index.html` in a modern browser or serve the `editor` folder from a local/static web server.

## 0.3 changes

- Added Place Exit tool. Tap a map cell and define a unique exit ID, destination map ID, destination arrival tile, facing direction, and transition type (walk-through or interaction).
- Export now includes exit rectangles and connection metadata in the existing v0.5 `exits` structure.
- Exit markers are shown on the map; enable Debug View to see exit IDs.
- Each connected area remains a separate editor project/export. Use unique area IDs and load all exported scripts after `maps.js` and before `game.js`.

## 0.2 changes

- Dedicated Paint / Add tool: paints the selected terrain into empty cells or replaces existing terrain.
- Dedicated Remove Tile tool: removes cells completely, creating irregular map outlines. Removed cells are stored as `null` in the editor project and export as `void` in the game map.
- Map dimensions still define a rectangular storage envelope; the terrain footprint inside it can now have irregular edges and holes.
- Undo / redo buttons plus Ctrl/Cmd+Z and Ctrl/Cmd+Y keyboard shortcuts.
- Bucket Fill for contiguous regions.
- Eyedropper to select the terrain under the pointer.
- Brush sizes apply to painting and removal.
- Drag interpolation helps avoid gaps during fast paint/remove strokes.
- Save/reopen project preserves empty cells and supports earlier v0.1 project files.
- Export uses the current v0.5 `AREA_DEFS`/`ops` map definition format and emits an `Object.assign(AREA_DEFS, ...)` script intended to load after `maps.js` and before `game.js`.
- Export checks that the map is not entirely empty and the spawn tile is present.
- Existing pan, zoom, grid and debug controls retained.

## Current v0.5 map format

`maps.js` defines `START_AREA` and `AREA_DEFS`. Each area has `name`, `w`, `h`, `seed`, `base`, `spawn`, `ops`, `exits` and `objects` fields. `game.js` `buildArea()` creates the runtime `Uint8Array` from `base` and ordered `fill`, `ellipse` and `border` operations. Exits and objects are separate definitions.

Editor export uses `base: 'void'` and emits row-wise `fill` operations for each contiguous run of placed terrain. This allows the existing operation parser to create an irregular footprint without changing the map storage format. The game needs a small `VOID` tile addition so removed cells render transparent and block movement. See `integration/README.md` and `integration/game-void-support.patch`.

## Important limitations

- Terrain artwork remains placeholder colour blocks.
- The editor currently offers grass, dirt/mud, stone, shallow freshwater and deep freshwater only.
- Export currently handles terrain and spawn only. Objects, object collision, farming states, crop placement, advanced transition editing/autotiling and decorations are future work.
- Debug mode shows the grid and the current v0.5 solid-water overlay; full object/exit debug overlays will be added with those editor tools.
- Current v0.5 `SOLID_TILE` flags mark both shallow and deep water as solid. The planned shallow-water walkability still requires a separate main-game change.

## Test sequence

1. Open `editor/index.html`.
2. Paint a small terrain layout, remove cells to create an irregular edge, and set the spawn on a placed tile.
3. Test undo/redo, save/reopen and pan/zoom.
4. Export the map JavaScript.
5. Follow `integration/README.md` to add VOID support and load the exported script into a copy of Windhaven Cove v0.5.
6. Temporarily set `START_AREA` to the exported area ID and test movement/collision in-game.
