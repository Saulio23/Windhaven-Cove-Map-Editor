// Example only. The World Editor generates this same structure for your actual map.
// This is an existing v0.5 AREA_DEFS definition with base 'void'.
Object.assign(AREA_DEFS, {
  farm_test: {
    name: 'Farm Test',
    w: 8,
    h: 8,
    seed: 11,
    base: 'void',
    spawn: [3, 3],
    ops: [
      ['fill', 'grass', 2, 0, 4, 1],
      ['fill', 'grass', 1, 1, 6, 1],
      ['fill', 'grass', 0, 2, 8, 4],
      ['fill', 'grass', 1, 6, 6, 1],
      ['fill', 'grass', 2, 7, 4, 1],
      ['fill', 'dirt', 2, 2, 3, 2],
      ['fill', 'stone', 5, 4, 2, 1]
    ],
    exits: [],
    objects: []
  }
});
