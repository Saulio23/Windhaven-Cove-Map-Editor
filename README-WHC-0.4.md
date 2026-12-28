# WHC World Editor 0.4.1 – Three-quarter Elevation

Standalone browser-based map editor for Windhaven Cove. Open `editor/index.html` in a modern browser or serve the `editor` folder from a local/static web server.

## 0.4.1 – Camera presentation and staircase footprint

- Updated the editor preview to use Windhaven Cove's **three-quarter top-down presentation**: square 16×16 world cells are retained (not diamond/isometric), ground is drawn back-to-front, tile tops have restrained directional lighting, and raised platforms expose their visible south/front and east/right retaining faces.
- Elevation remains independent of terrain type. Each elevation level uses the working 32px rise.
- Staircases are now **2 tiles wide by default**, measured perpendicular to the direction of travel. North–south stairs span two tiles east–west; east–west stairs span two tiles north–south. The placement prompt allows a different width from 1–8 tiles.
- Staircase width is saved in project files and exported as `widthTiles`; older staircase records without this property are interpreted as 2 tiles wide.
- Stair placement checks that every tile in the selected width footprint exists before placing the staircase.

## 0.4 – Elevation update (retained)

- Per-tile elevation values from **0 to 7**. Existing 0.1–0.3 projects without elevation data load at elevation 0.
- **Raise**, **Lower**, and **Elevation Paint** tools. Raise/lower changes one level per stroke; Elevation Paint sets the selected elevation.
- New terrain painted with Paint / Add uses the selected elevation.
- Each elevation level is represented by a **32px visual rise** (two 16px tile heights). This remains a working value to test against the eventual player sprite and final art.
- Ground remains flat; the editor does not create freely traversable sloped ground.
- Cliff faces are generated from adjacent elevation differences. Cliff material defaults are derived from adjacent terrain types and can be overridden per edge.
- **Cliff Override** supports `earth`, `sandstone`, `rock`, `packed-earth`, `brick`, `stone`, and `timber`; choose `AUTO` to remove an override.
- Optional **Ghost lower terrain** view and elevation labels in Debug View.
- Save/reopen preserves elevation, stairs and cliff overrides. Legacy projects load at level 0.
- Export retains the existing `AREA_DEFS` structure and exit schema, and adds an optional `elevation` object for the future main-game patch.

## Important: main-game support is a separate update

The bundled v0.3 `game.js` is retained unchanged and does not read or render the new `elevation` property. The editor export is forward-compatible metadata; elevation has no gameplay effect until the separate main-game elevation patch is installed. The editor preview is not yet a shared renderer module, so the main-game patch must reproduce the same camera, cliff and stair geometry (or extract a shared renderer). See `integration/ELEVATION_MAP_FORMAT.md`.

## Existing 0.3 functionality retained

- Place Exit with walk-through / interaction modes, destination area, arrival tile and facing.
- Paint / Add, Remove Tile, Pan / Move, Bucket Fill and Eyedropper.
- Brush sizes, drag interpolation, undo/redo, save/reopen, resize, zoom, grid and debug view.
- Export custom map scripts using `Object.assign(AREA_DEFS, ...)`.

## Basic test sequence

1. Open `editor/index.html` on the device/browser you use for map editing.
2. Paint a flat area at elevation 0, then paint or raise a neighbouring area to levels 1 and 2. Inspect the top surfaces and visible front/right cliff faces.
3. Change terrain on either side of a cliff and confirm automatic material selection changes; add a manual override and confirm it persists.
4. Place a north–south staircase and confirm it spans two adjacent tiles across its width. Repeat for east–west; try a custom width.
5. Save, reopen and export. Confirm `widthTiles` is retained for each staircase and the existing `ops` and `exits` data is unchanged.
6. Test undo/redo, resize, irregular void edges and legacy project loading.

## Current limitations

- The three-quarter editor preview retains the existing square map grid and current tile palette; it is a camera-consistent preview rather than a shared renderer module. The bundled main game remains unchanged, so final matching and gameplay need the separate game patch.
- Cliff face art and staircase art are procedural editor previews, not final pixel-art assets. Detailed corner junctions, polished retaining-wall tiles and final stair sprites remain future art work.
- Only the visible south/front and east/right cliff faces are generated for the fixed camera orientation.
- Stair placement stores connection metadata and a two-dimensional footprint. The main-game patch must validate both level endpoints, enforce collision, and implement player movement across the stairs.
- The 32px rise is still a working target; test it against the actual player sprite before locking it.
