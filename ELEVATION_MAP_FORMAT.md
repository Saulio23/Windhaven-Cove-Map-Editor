# WHC elevation map data – 0.4.1 editor contract

This document defines the optional data written by WHC World Editor 0.4.1. It is intended for the separate Windhaven Cove main-game elevation patch.

## Location in an exported area

The editor retains the existing map fields (`name`, `w`, `h`, `seed`, `base`, `spawn`, `ops`, `exits`, `objects`) and adds an optional `elevation` object:

```js
AREA_DEFS.example_area.elevation = {
  version: 1,
  levels: [/* row-major w*h values: integer 0–7, or null for void */],
  levelHeightPx: 32,
  camera: "three-quarter-top-down-square-grid",
  stairs: [
    {
      id: "stair_1",
      x: 12,
      y: 8,
      orientation: "ns", // or "ew"
      widthTiles: 2,
      fromLevel: 0,
      toLevel: 1,
      bidirectional: true
    }
  ],
  cliffMaterialMode: "auto-with-overrides",
  cliffOverrides: { "12,8,S": "brick" }
};
```

`levels` is row-major, exactly like `ops`-built tile storage: index = `y * w + x`. A null tile has a null elevation. Old maps with no `elevation` object must default every non-void tile to elevation 0. The `camera` field documents the intended fixed camera; it does not change map coordinates.

## Elevation rules

- Supported editor range: 0–7 inclusive.
- `levelHeightPx` is 32 in this release (two logical 16px tile heights per elevation step).
- Elevation is independent of terrain type. Ground tiles remain flat.
- Ordinary movement within one level is unchanged; elevation changes require an explicit transition such as a staircase.
- Cliff faces are derived from neighbouring elevation differences, not stored as replacement terrain tiles.
- The intended view is three-quarter top-down with a square tile grid (not diamond/isometric). The editor draws back-to-front and shows visible south/front and east/right faces.

## Staircase records

- `x`, `y` identify the north-west tile of the staircase footprint.
- `orientation` is `ns` (north–south travel) or `ew` (east–west travel).
- `widthTiles` is the width perpendicular to travel. Default is **2**. For `ns`, the footprint extends across X; for `ew`, it extends across Y.
- Older staircase records with no `widthTiles` should be interpreted as width 2.
- `fromLevel` and `toLevel` identify the connected elevations; they must differ.
- `bidirectional` is currently exported as `true`; the game patch must validate both endpoints and actual ground before allowing traversal.
- The editor checks that all footprint cells exist when placing stairs, but endpoint validation and player movement belong to the game patch.

## Cliff overrides

- Cliff faces are generated automatically from elevation boundaries.
- Material defaults are inferred from terrain types on both sides.
- `cliffOverrides` keys are `"x,y,dir"`, where `dir` is `S` (south/front) or `E` (east/right).
- Values are `earth`, `sandstone`, `rock`, `packed-earth`, `brick`, `stone`, or `timber`. Missing keys mean automatic selection.

## Compatibility and staged rollout

The bundled v0.3 game parser ignores unknown area properties, so the optional `elevation` object does not alter existing terrain, exits or objects. This is a data-format contract, not a claim that v0.3 gameplay supports elevation. A separate game patch must:

1. Read and validate `area.elevation.levels`, defaulting legacy maps to zero.
2. Render ground using the fixed three-quarter camera presentation and generate matching cliff faces with material overrides.
3. Depth-sort cliffs, objects and the player consistently.
4. Add collision barriers at elevation boundaries, except at valid staircase connections.
5. Validate the full staircase footprint and both endpoint levels; change player elevation only while traversing a valid staircase.
6. Preserve existing map exits, object definitions, saves and old maps.

Do not rename or repurpose existing `ops` or `exits` fields to carry elevation.
