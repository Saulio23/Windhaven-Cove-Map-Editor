# WHC World Editor 0.4 – Elevation

Standalone browser-based map editor for Windhaven Cove. Open `editor/index.html` in a modern browser or serve the `editor` folder from a local/static web server.

## 0.4 – Elevation update

- Added per-tile elevation values from **0 to 7**. Existing 0.1–0.3 projects without elevation data load at elevation 0.
- Added **Raise**, **Lower**, and **Elevation Paint** tools. Raise/lower changes one level per stroke; Elevation Paint sets the selected elevation.
- New terrain painted with Paint / Add uses the selected elevation.
- Each elevation level is represented by a **32px visual rise** (two 16px tile heights). This is a working value to test against the eventual player sprite and final art.
- Elevated ground is rendered at its height offset. Ground remains flat; the editor does not create freely traversable sloped ground.
- Cliff faces are generated from adjacent elevation differences. This first implementation draws the south- and east-facing visible faces for the current game camera orientation; adjoining faces naturally form basic corners and junctions.
- Cliff material defaults are derived from the terrain pair: sand → sandstone, path/stone → dressed stone, wood surfaces → timber, dirt → packed earth, and otherwise natural earth/rock. Material is recalculated from the current neighbouring terrain unless overridden.
- Added **Cliff Override**. Select an elevated tile, choose its visible south/east cliff edge, and select a material. Choose `AUTO` to remove overrides for that tile. Overrides are stored per edge.
- Added **Place Stairs** with north–south (`ns`) and east–west (`ew`) orientation, explicit lower/upper elevation values, and a bidirectional flag. Stairs are stored as explicit connections; they do not turn ordinary ground into slopes.
- Added optional **Ghost lower terrain** view and elevation labels in Debug View.
- Save/reopen preserves elevation, stairs and cliff overrides. Legacy v0.3 connection data is retained.
- Export retains the existing `AREA_DEFS` structure and existing exit schema, and adds an optional `elevation` object for the future main-game patch.

## Important: main-game support is a separate update

The supplied v0.3 `game.js` does not read or render the new `elevation` property. The editor export is deliberately forward-compatible metadata; maps continue to load using the existing terrain and exits, but elevation has no gameplay effect until the separate main-game elevation patch is installed. See `integration/ELEVATION_MAP_FORMAT.md`.

## Existing 0.3 functionality retained

- Place Exit with walk-through / interaction modes, destination area, arrival tile and facing.
- Paint / Add, Remove Tile, Pan / Move, Bucket Fill and Eyedropper.
- Brush sizes, drag interpolation, undo/redo, save/reopen, resize, zoom, grid and debug view.
- Export custom map scripts using `Object.assign(AREA_DEFS, ...)`.

## Basic elevation test

1. Open `editor/index.html`.
2. Paint a patch of ground at elevation 0.
3. Select elevation 1 and use Paint / Add or Elevation Paint on a neighbouring patch. Try levels 2 and 3 as well.
4. Observe the raised ground and generated cliff faces. Change terrain on either side and confirm automatic material changes.
5. Use Cliff Override on a visible boundary, choose `brick` or `stone`, then change adjacent terrain. Confirm the override remains. Use `AUTO` to restore automatic material selection.
6. Place both `ns` and `ew` stairs and inspect their metadata after saving/reopening.
7. Test undo/redo, resize, save/reopen, exits, irregular void edges and export.
8. Inspect the exported `elevation` object. Do not expect the supplied v0.3 game to display or use elevation yet.

## Current first-pass limitations

- The editor previews elevation using the same orthogonal 16×16 tile projection and base terrain palette as the supplied v0.3 game renderer. It is not yet a shared renderer module; a later renderer refactor can make the game and editor call the same drawing code.
- Cliff face art is procedural placeholder shading. Material families and geometry are data-driven, but final pixel-art cliff tiles, detailed corner pieces, inner/outer junctions and polished stair sprites are future art work.
- The current editor draws visible south/east cliff faces for the camera orientation used by the supplied game. The game patch must implement matching geometry, collision and depth ordering, and can refine hidden-edge handling.
- Stair placement stores a one-tile connection record and previews it as a simple stair marker. The main-game patch must enforce valid ground endpoints, elevation transitions and player movement rules.
- The 32px rise is a working minimum/target, not a final art lock. Test against the actual player sprite before finalising.
