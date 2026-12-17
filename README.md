# Windhaven Cove custom-map integration (v0.5)

The editor exports a JavaScript file containing an `Object.assign(AREA_DEFS, {...})` call. It must be loaded **after `maps.js` and before `game.js`**. This preserves the existing area-definition/build pipeline; it does not introduce a second map format.

## Why a small game-code change is required

The v0.5 runtime stores terrain in a `Uint8Array` and supports tile IDs 0–11. A removed editor cell must be represented by a new `void` tile ID (12). It must be invisible when drawn but solid for movement, so players cannot walk outside the irregular map shape. The editor exports `base: 'void'` and normal existing `fill` operations for all placed cells.

Apply `game-void-support.patch` to the exact v0.5 `game.js`, or make these three changes manually:

1. Add `VOID: 12` to the `T` object.
2. Append `1` to `SOLID_TILE` and add `void: 12` to `TILE_NAMES`.
3. At the very start of `drawTile(t, x, y, time)`, add `if (t === T.VOID) return;`.

The patch file contains only these changes. It intentionally does not change shallow-water movement; v0.5 currently treats shallow water as solid, and that is a separate gameplay change.

## Load the exported custom map

1. Put the exported `farm_test.maps_custom.js` (or whatever filename the editor gives you) in the same folder as `maps.js` and `game.js`.
2. In `index.html`, add the custom map script between the existing map and game scripts:

```html
<script src="maps.js"></script>
<script src="farm_test.maps_custom.js"></script>
<script src="game.js"></script>
```

3. In `maps.js`, temporarily change `const START_AREA = 'beach_s';` to the exported Area ID (for the default editor project this is `farm_test`). This makes the exported area the starting playable area for the test. Change it back after testing if desired.
4. Keep the custom map ID unique. If it duplicates an existing key, it intentionally replaces that area definition.
5. Open/reload the game. `game.js` calls `resetAreas()` during startup, after the custom script has extended `AREA_DEFS`, so the custom area is built by the existing `buildArea()` function.

## What should work in the first export test

- Map width/height and 16px tile layout.
- Grass, dirt/mud, natural stone, shallow freshwater and deep freshwater, using existing v0.5 tile names.
- Irregular outlines: removed cells are invisible `void` and block movement.
- Spawn position.
- Existing game rendering, collision and player movement over the exported terrain.

## Not yet exported by World Editor 0.2

Exits/doors, placed objects, object collision boxes, farming soil states, crop placement, decorative overlays, seasonal variants and autotile metadata. These remain later editor milestones. The initial export is a terrain-only playable test area.

## Important boundary detail

The map's width and height remain a rectangular storage envelope, as required by the existing `buildArea()` system. The visible/playable map shape inside that envelope can be irregular because individual cells can be `void`. The area still has a rectangular maximum coordinate range, but the player cannot walk through the void cells.
