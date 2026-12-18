# Windhaven Cove – Map Connections Test Release 0.3

This package contains:
- `WHC_World_Editor_0.3/editor/` – updated editor with Place Exit support.
- `WindhavenCove_Connection_Test/` – game build based on the supplied v0.5 release, retaining the original farm area and adding two custom test areas.

## Test the two custom areas
1. Upload the contents of `WindhavenCove_Connection_Test/` as a complete test build (keep the files together).
2. Open the game and create a **new save**. The test build starts at `connection_test_a`.
3. Walk east along the path to the far eastern boundary. This should automatically transition to `connection_test_b`.
4. In Map B, walk to the western boundary to return to Map A.
5. Return to Map A and approach the 3-tile doorway near the north-central path. Face the doorway and press the existing Use/Action button. It should transfer to Map B's southern doorway arrival point.
6. Face and interact with Map B's southern doorway to return to Map A.
7. Confirm the fade and cooldown prevent immediate repeated transitions.

The two areas each define their own explicit return exits. Walk-through and interaction links are not auto-reversed.

## Editor Place Exit tool
Open `WHC_World_Editor_0.3/editor/index.html`. Select **Place Exit**, then tap the cell where the exit should be placed. Follow the prompts for ID, destination Area ID, arrival X/Y, arrival facing, and mode (`walk` or `interact`). Export each area separately. Load all custom map scripts after `maps.js` and before `game.js`.

For the first editor test, use two projects with distinct Area IDs and make sure every destination ID exactly matches the other project's Area ID. Destination coordinates should be walkable and outside another exit rectangle.

## Notes
- The supplied v0.5 farm remains in `maps.js`; only `START_AREA` is temporarily set to `connection_test_a` for this dedicated test build.
- This package includes VOID tile support needed by irregular editor maps.
- Existing v0.5 edge exits continue to work as automatic transitions. Existing doors without a `mode` retain their old automatic behaviour for backwards compatibility.
- No shallow-water movement changes are included.
- Start a new save for this test because existing saves preserve their previous area.
