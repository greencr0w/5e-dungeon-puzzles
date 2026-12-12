/**
 * Display names for part types. A dungeon chamber: features (puzzles, or a lock's
 * pins), sealed doors, the way on, treasure, traps and a doom clock. The engine keeps the hacking sim's type ids
 * (directory, firewall, root...) so fixes port across; players and GMs only see these.
 */
export const TYPE_LABEL: Record<string, string> = {
  entry: 'Chamber entrance',
  directory: 'Feature',
  data: 'Treasure',
  firewall: 'Sealed door',
  root: 'The way on',
  control: 'Mechanism',
  security: 'Arcane Lock',
  threat: 'Guardian',
  skill: 'Other approach',
  alarm: 'Alarm',
  feedback: 'Poison needle',
  shockgrid: 'Blade or dart trap',
  lockout: 'Jamming plate',
  wipe: 'Acid vial',
  'fake-shell': 'False set',
  trace: 'Doom clock',
  reveal: 'Inspect',
  diagnose: 'Study the chamber',
  search: 'Detect Magic',
};

/** Part categories for the editor's type picker. */
export const CATEGORY_LABEL: Record<string, string> = {
  network: 'Chamber features',
  module: 'Behind them',
  countermeasure: 'Traps',
  special: 'Aids',
};
