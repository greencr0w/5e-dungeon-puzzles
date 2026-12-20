import { addNode, createEncounter, randomBoard } from '../engine';
import type { randomPuzzle } from '../engine';
import type { Encounter, NetNode, Ruleset } from '../engine';

type Spec = [key: string, type: NetNode['type'], parent: string, x: number, y: number, partial?: Partial<NetNode> & { guardKeys?: string[]; requiresKeys?: string[] }];

/** A ready-made lock that uses every part type, for trying the app out. */
function build(enc: Encounter, specs: Spec[]): { enc: Encounter; ids: Record<string, string> } {
  const ids: Record<string, string> = { entry: enc.nodes[0]!.id };
  for (const [key, type, parent, x, y, partial = {}] of specs) {
    const { guardKeys, requiresKeys, ...rest } = partial;
    const r = addNode(enc, type, {
      ...rest,
      parentId: ids[parent],
      position: { x, y },
      guards: (guardKeys ?? []).map((k) => ids[k]!),
      ...(requiresKeys ? { requires: requiresKeys.map((k) => ids[k]!) } : {}),
    });
    enc = r.encounter;
    ids[key] = r.node.id;
  }
  return { enc, ids };
}

/**
 * A heist that shows the table extras: case the place first, a complications
 * deck, listening for tells, the timing bar, a spiteful lock and two puzzles
 * that give an edge (a riddle door and a sliding tile seal).
 */
export function heistEncounter(ruleset: Ruleset): Encounter {
  let enc = createEncounter(ruleset, 'Demo heist: The Gilded Seal Vault');
  enc = { ...enc, nodes: enc.nodes.map((n) => ({ ...n, name: 'Vault Antechamber', position: { x: 520, y: 0 } })) };
  const specs: Spec[] = [
    ['riddle', 'firewall', 'entry', 260, 160, {
        name: 'Riddle Door',
        tier: 1,
        puzzle: { kind: 'riddle', mode: 'edge', clue: 'Carved over the lintel: "The more of me you take, the more you leave behind."', answer: 'footsteps' },
      }],
    ['cellar', 'data', 'riddle', 80, 320, { name: 'Wine Cellar', tier: 0, content: 'Dusty racks. One bottle is a lever: it is labelled "Vintage of the Founding".' }],
    ['tumbler1', 'directory', 'riddle', 300, 320, { name: 'Brass Tumbler', tier: 1 }],
    ['seal', 'firewall', 'entry', 780, 160, {
        name: 'Gilded Seal',
        tier: 2,
        magical: true,
        puzzle: { kind: 'tiles', mode: 'edge', clue: 'A round golden seal, cut into nine tiles and slid out of true. One tile is missing.', tiles: [1, 3, 5, 7, 4, 6, 2, 8, 0], sequence: [8, 2, 7, 4, 2, 8, 6, 5, 3, 2, 5, 6] },
      }],
    ['tumbler2', 'directory', 'seal', 640, 320, { name: 'Steel Tumbler', tier: 2 }],
    ['tumbler3', 'directory', 'seal', 900, 320, { name: 'Mithral Tumbler', tier: 3 }],
    ['needle', 'feedback', 'seal', 1100, 320, { name: 'Needle Trap', tier: 2, guardKeys: ['tumbler3'] }],
    ['bolt', 'root', 'tumbler2', 760, 480, { name: 'Vault Bolt', tier: 3, requiresKeys: ['tumbler1', 'tumbler2', 'tumbler3'] }],
    ['crown', 'data', 'bolt', 760, 640, { name: 'Coronation Crown', tier: 3, content: 'The crown of the old queen. The guild will pay ten thousand for it, the crown prince rather more.' }],
    ['patrol', 'trace', 'entry', 1100, 160, { name: 'Vault Wardens', tier: 2, variant: 'located' }],
  ];
  const built = build(enc, specs);
  return {
    ...built.enc,
    settings: { ...built.enc.settings, curse: 'spiteful', noiseLimit: 6 },
    timingBar: true,
    tells: true,
    planning: { rolls: 3, dc: 13 },
    complications: { every: 2 },
    objectives: [
      {
        id: 'goal-crown',
        kind: 'open',
        nodeId: built.ids.crown!,
        label: 'Lift the Coronation Crown',
        rewards: [{ kind: 'loot', title: 'Coronation Crown', text: 'Gold, sapphires and a very large problem.' }],
      },
    ],
    loot: 'Racks of minted bars stamped with the royal seal: 2,000 gp, too heavy to carry all of it.',
  };
}

export function demoEncounter(ruleset: Ruleset): Encounter {
  let enc = createEncounter(ruleset, "Demo: The Moneylender's Strongroom");
  enc = { ...enc, nodes: enc.nodes.map((n) => ({ ...n, name: 'Strongroom Door', position: { x: 680, y: 0 } })) };
  const ids: Record<string, string> = { entry: enc.nodes[0]!.id };
  // Phase 1 reuses the hacking node types: directory = pin, firewall = ward, root = bolt,
  // security = Arcane Lock, feedback = poison needle, shockgrid = blade trap, and so on.
  const specs: Spec[] = [
    ['latch', 'directory', 'entry', 160, 160, { name: 'Outer Latch', tier: 0, content: 'A simple latch on the outer grille. It lifts with a knife blade.' }],
    ['ledger', 'data', 'latch', 0, 320, { name: 'Clerk\'s Ledger', tier: 0, content: 'Day 41: Lord Vahn, 300 gp, at 20% a month.\nDay 42: the master says the cellar word is still "aurora". Change it, master.' }],
    ['grille', 'control', 'latch', 170, 320, { name: 'Iron Grille', tier: 1, variant: 'door', content: 'The iron grille swings open onto the stair.' }],
    ['inspect', 'reveal', 'latch', 320, 320, { name: 'Scratched Keyplate', tier: 1 }],
    ['ward', 'firewall', 'entry', 680, 160, {
        name: 'Warded Keyway',
        tier: 1,
        // Mechanical puzzle: pick past the wards, or cut a blank that slips by them.
        puzzle: { kind: 'wards', mode: 'or', clue: 'An old warded keyway, deep and dark. Iron wards jut into it at odd places. A blank key hangs from the clerk\'s nail.', sequence: [1, 3, 0, 2, 1] },
      }],
    ['jam', 'lockout', 'entry', 1180, 160, { name: 'Jamming Plate', tier: 1 }],
    ['arcane', 'security', 'ward', 480, 320, {
        name: 'Arcane Lock',
        tier: 2,
        puzzle: {
          kind: 'runes',
          mode: 'and',
          clue: 'Four runes ring the keyhole. Scratched beneath in a clerk\'s hand: "Gift, then the Gate, then Hail, and Ur last."',
          sequence: [4, 11, 6, 1],
        },
      }],
    ['pin1', 'directory', 'ward', 660, 320, { name: 'First Pin', tier: 1 }],
    ['pin2', 'directory', 'ward', 900, 320, { name: 'Second Pin', tier: 2 }],
    ['pin3', 'directory', 'ward', 1240, 320, { name: 'Third Pin', tier: 3 }],
    ['glyph', 'shockgrid', 'ward', 1420, 320, { name: 'Glyph of Warding', tier: 2, magical: true, guardKeys: ['pin3'], trigger: 'fail' }],
    ['letters', 'data', 'pin1', 480, 480, { name: 'Bundle of Letters', tier: 1, password: 'aurora', content: 'The chest in the cellar is not coin. Do not let the magistrate see the bill of sale.' }],
    ['purse', 'data', 'pin1', 640, 480, { name: 'Hidden Purse', tier: 1, membersOnly: true, content: '40 gp and a signet ring with a stranger\'s crest.' }],
    ['bell', 'alarm', 'pin1', 800, 480, { name: 'Door Bell', tier: 1, variant: 'siren' }],
    ['shutter', 'control', 'pin2', 900, 640, { name: 'Window Shutters', tier: 2, variant: 'camera', content: 'The shutters drop; nobody outside can see in.' }],
    ['panel', 'skill', 'pin2', 960, 480, { name: 'Loose Panel', tier: 2, skill: 'investigation', locked: true, content: 'Behind the panel a narrow gap runs to the bolt housing.' }],
    ['portcullis', 'control', 'pin2', 1080, 640, { name: 'Cellar Portcullis', tier: 3, variant: 'generic', content: 'The cellar portcullis rattles up.' }],
    ['needle', 'feedback', 'pin2', 1120, 480, { name: 'Poison Needle', tier: 2, guardKeys: ['shutter', 'portcullis'] }],
    ['feel', 'diagnose', 'pin2', 760, 640, { name: 'Feel the Pins', tier: 1 }],
    ['bolt', 'root', 'pin3', 1240, 480, { name: 'Main Bolt', tier: 3, requiresKeys: ['pin1', 'pin2', 'pin3'] }],
    ['sale', 'data', 'pin3', 1420, 480, { name: 'Bill of Sale', tier: 3, content: 'Sold: one child of the Vahn house, to the Red Hand. Paid in full.' }],
    ['falseset', 'fake-shell', 'pin3', 1600, 480, { name: 'False Set', tier: 3, guardKeys: ['sale'], content: 'Sold: one cart and two mules, to the Red Hand. Paid in full.' }],
    ['acid', 'wipe', 'pin3', 1420, 640, { name: 'Acid Vial', tier: 2, trigger: 'fail', guardKeys: ['sale'] }],
    // The patrol is separate from the lock: it walks its rounds from the start.
    ['patrol', 'trace', 'entry', 160, 640, { name: 'Night Watch Patrol', tier: 2, variant: 'located' }],
    ['guardian', 'threat', 'pin3', 1240, 640, { name: 'Animated Lock', tier: 3, guardKeys: ['bolt'] }],
    ['blade', 'shockgrid', 'pin3', 1060, 800, { name: 'Scything Blade', tier: 2, guardKeys: ['bolt'], trigger: 'fail5' }],
  ];
  for (const [key, type, parent, x, y, partial = {}] of specs) {
    const { guardKeys, requiresKeys, ...rest } = partial;
    const r = addNode(enc, type, {
      ...rest,
      parentId: ids[parent],
      position: { x, y },
      guards: (guardKeys ?? []).map((k) => ids[k]!),
      ...(requiresKeys ? { requires: requiresKeys.map((k) => ids[k]!) } : {}),
    });
    enc = r.encounter;
    ids[key] = r.node.id;
  }
  const objectives: Encounter['objectives'] = [
    { id: 'goal-bolt', kind: 'root', label: 'Draw the main bolt' },
    {
      id: 'goal-sale',
      kind: 'open',
      nodeId: ids.sale!,
      label: 'Find proof of the Vahn sale',
      rewards: [
        { kind: 'lore', title: 'The Red Hand', text: 'The Red Hand is no street gang: its seal matches the one on the magistrate\'s own warrants.' },
        { kind: 'loot', title: 'Bill of Sale', text: 'Signed and sealed. Enough to hang the moneylender, or to bargain with.' },
      ],
    },
  ];
  return { ...enc, objectives, loot: 'Three iron-bound chests: 640 gp in mixed coin, a ledger of debts owed by half the city council, and a signet ring of House Vahn.' };
}

/**
 * A wizard's coffer that shows off wards: an Arcane Lock on the lid, a Glyph of
 * Warding on the inner tray, an Alarm on the strap, a false bottom hidden by
 * an illusion, and gnomish techno-arcana (arcane clockwork, a charged coil and a
 * runic engine holding the last bolt). Detect Magic, Arcana, Investigation, Knock and Dispel Magic all
 * have something to do here.
 */
export function wardedDemoEncounter(ruleset: Ruleset): Encounter {
  let enc = createEncounter(ruleset, "Demo: The Archmage's Coffer");
  enc = { ...enc, nodes: enc.nodes.map((n) => ({ ...n, name: 'Coffer Keyhole', position: { x: 480, y: 0 } })) };
  const ids: Record<string, string> = { entry: enc.nodes[0]!.id };
  const specs: Spec[] = [
    ['strap', 'directory', 'entry', 160, 160, {
        name: 'Leather Strap',
        tier: 0,
        content: 'A buckled strap. Something hums faintly in the buckle.',
        ward: { kind: 'glyph', power: 'alarm', name: 'Alarm', level: 1, dc: 14, effect: 'alarm', school: 'abjuration' },
      }],
    ['lid', 'directory', 'entry', 480, 160, {
        name: 'Silver Lid Lock',
        tier: 2,
        ward: { kind: 'seal', power: 'arcane-lock', name: 'Arcane Lock', level: 2, dc: 15, bonus: 10, school: 'abjuration', password: 'Nyx' },
      }],
    ['cogs', 'directory', 'strap', 0, 320, {
        name: 'Clockwork Tumbler',
        tier: 1,
        content: 'A brass tumbler that ticks softly. Behind it, a spare key on a hook.',
        ward: { kind: 'seal', power: 'clockwork-ward', name: 'Arcane clockwork', level: 3, dc: 14, bonus: 5, school: 'transmutation', altCheck: "Intelligence with tinker's tools" },
      }],
    ['coil', 'data', 'cogs', 0, 480, {
        name: 'Copper Coil Drawer',
        tier: 1,
        content: 'A drawer of copper wire, lodestones and a spare arcane focus.',
        ward: { kind: 'glyph', power: 'arcane-capacitor', name: 'Arcane capacitor', level: 4, dc: 14, effect: 'damage', damage: '4d10', damageType: 'lightning', save: 'Dexterity', school: 'evocation', altCheck: "Intelligence with tinker's tools" },
      }],
    ['note', 'data', 'strap', 160, 320, { name: 'Tucked Note', tier: 0, content: 'Apprentice: the coffer answers to the name of my old cat. Do NOT touch the tray.' }],
    ['tray', 'data', 'lid', 400, 320, {
        name: 'Inner Tray',
        tier: 1,
        content: 'Spell components, neatly labelled, and a ring of brass keys.',
        ward: { kind: 'glyph', power: 'glyph-of-warding', name: 'Glyph of Warding', level: 3, dc: 15, effect: 'damage', damage: '5d8', damageType: 'thunder', save: 'Dexterity', school: 'abjuration' },
      }],
    ['bottom', 'data', 'lid', 600, 320, {
        name: 'False Bottom',
        tier: 2,
        content: 'A slim spellbook bound in grey leather: the archmage\'s travelling book.',
        ward: { kind: 'veil', power: 'illusory-wall', name: 'Major Image', level: 3, dc: 15, school: 'illusion' },
      }],
    ['seal', 'root', 'bottom', 600, 480, {
        name: 'Sealed Compartment',
        tier: 2,
        content: 'The last compartment slides open.',
        ward: { kind: 'seal', power: 'runic-engine', name: 'Runic engine', level: 6, dc: 15, barrier: true, school: 'abjuration', altCheck: "Intelligence with tinker's tools", note: 'A gnomish engine of runes and brass gears holds the bolt. Stop it with a strong dispel, Arcana, or a tinker\'s hands.' },
      }],
  ];
  for (const [key, type, parent, x, y, partial = {}] of specs) {
    const { guardKeys: _g, requiresKeys: _r, ...rest } = partial;
    const r = addNode(enc, type, { ...rest, parentId: ids[parent], position: { x, y } });
    enc = r.encounter;
    ids[key] = r.node.id;
  }
  const objectives: Encounter['objectives'] = [
    { id: 'goal-book', kind: 'open', nodeId: ids.bottom!, label: "Find the archmage's spellbook", rewards: [{ kind: 'loot', title: 'Travelling spellbook', text: 'Holds Arcane Lock, Glyph of Warding, Knock and two spells nobody at the table recognises.' }] },
  ];
  return { ...enc, objectives, objectiveMode: 'all' };
}


/** A seeded random source so the demo chamber is the same every time. */
function seeded(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 1_000_000) / 1_000_000;
  };
}

/** A ready-made chamber with one of every chamber puzzle, a doom clock and a way on. */
export function demoChamber(ruleset: Ruleset): Encounter {
  const rnd = seeded(20261212);
  let enc = createEncounter(ruleset, 'Demo: The Drowned Shrine');
  enc = { ...enc, nodes: enc.nodes.map((n) => ({ ...n, name: 'Flooded Stair', position: { x: 600, y: 0 } })) };
  const ids: Record<string, string> = { entry: enc.nodes[0]!.id };
  const board = (kind: Parameters<typeof randomPuzzle>[0], o: Parameters<typeof randomBoard>[2] = {}) => randomBoard(kind as never, rnd, o).board;
  const plates = randomBoard('plates', rnd, { cols: 5, rows: 6 });
  const specs: Spec[] = [
    ['tiles', 'directory', 'entry', 0, 160, {
      name: 'Wall of Faces',
      tier: 1,
      content: 'Behind the last pair, a niche holds a silver key shaped like a fish.',
      puzzle: { kind: 'memory', mode: 'hints', clue: 'Twelve stone tiles, each turned to the wall. The priests who drowned here carved a face on each, and every face has a twin.', board: board('memory', { cols: 4, rows: 3 }) },
    }],
    ['chimes', 'directory', 'entry', 240, 160, {
      name: 'The Singing Priest',
      tier: 2,
      content: 'The statue lowers its hands. A drain gurgles open somewhere below.',
      puzzle: { kind: 'chimes', mode: 'hints', clue: 'A bronze priest stands knee-deep in water, four chimes hung about him. He strikes a tune and waits. "Answer the hymn," reads the plinth, "and the waters will hear."', board: board('chimes', { length: 6 }) },
    }],
    ['mural', 'directory', 'entry', 480, 160, {
      name: 'The Broken Mural',
      tier: 1,
      puzzle: { kind: 'mural', mode: 'hints', clue: 'The shrine\'s great mural was smashed and set back wrong, panel by sliding panel. Restore it.', board: { ...(board('mural', { size: 3 }) as object), picture: 2 } as never },
    }],
    ['channels', 'directory', 'entry', 720, 160, {
      name: 'Channel Floor',
      tier: 2,
      content: 'The basin fills and the far grate lifts with a groan.',
      puzzle: { kind: 'channels', mode: 'hints', clue: 'Water spills from a lion\'s mouth onto a floor of carved stones. A dry basin waits across the room, a sluice gate beside the spout.', board: board('channels', { cols: 5, rows: 4, fluid: 'water' }) },
    }],
    ['plates', 'directory', 'entry', 960, 160, {
      name: 'The Glyph Floor',
      tier: 2,
      puzzle: { kind: 'plates', mode: 'hints', clue: plates.clue, board: plates.board },
    }],
    ['mirrors', 'directory', 'entry', 1200, 160, {
      name: 'Hall of Mirrors',
      tier: 3,
      puzzle: { kind: 'mirrors', mode: 'hints', clue: 'A sunbeam slants through a crack in the dome. Bronze mirrors stand on pivots, three dull gems are set in the floor, and two jars of lamp oil stand where a careless priest left them.', board: board('mirrors', { cols: 6, rows: 5 }) },
    }],
    ['bells', 'directory', 'entry', 1440, 160, {
      name: 'The Drowned Bells',
      tier: 1,
      puzzle: { kind: 'bells', mode: 'hints', clue: 'Seven ropes hang from the dark, each tied to a bell. Pull one and it swings with both its neighbours: a silent bell rings, a ringing one falls still. "When all seven sing, the door will wake."', board: board('bells', { layout: 'ring' }) },
    }],
    ['door', 'root', 'entry', 600, 400, {
      name: 'The Shrine Door',
      tier: 2,
      requiresKeys: ['tiles', 'chimes', 'mural', 'channels', 'plates', 'mirrors', 'bells', 'riddle'],
      puzzle: { kind: 'riddle', mode: 'hints', clue: 'Carved on the door: "I have a bed but never sleep, a mouth but never speak. I run but never walk. Say my name and enter."', answer: 'river | a river | the river' },
    }],
    ['riddle', 'directory', 'entry', 1680, 160, {
      name: 'The Weeping Face',
      tier: 1,
      content: 'The stone face stops weeping. Its eyes slide aside to show two pearls.',
      puzzle: { kind: 'riddle', mode: 'hints', clue: 'A stone face weeps into the flood. "The more I dry, the wetter I become. What am I?"', answer: 'towel | a towel' },
    }],
    ['reliquary', 'data', 'door', 600, 560, { name: 'Reliquary', tier: 2, content: 'A drowned saint\'s reliquary: a pearl rosary (250 gp), a silver censer (75 gp), and a +1 trident wrapped in oilcloth.' }],
    ['water', 'trace', 'entry', 1440, 400, { name: 'Rising Water', tier: 2, variant: 'custom', content: 'The water closes over your heads. Everyone must start swimming (Athletics checks, see the rules for holding your breath), and nothing more can be solved until the water drops.' }],
    ['darts', 'shockgrid', 'entry', 960, 400, { name: 'Dart Slits', tier: 2, guardKeys: ['plates'], trigger: 'fail' }],
  ];
  for (const [key, type, parent, x, y, partial = {}] of specs) {
    const { guardKeys, requiresKeys, ...rest } = partial;
    const r = addNode(enc, type, { ...rest, parentId: ids[parent], position: { x, y } });
    enc = r.encounter;
    ids[key] = r.node.id;
  }
  // Second pass: guards and requirements, now every id exists.
  enc = {
    ...enc,
    nodes: enc.nodes.map((n) => {
      const spec = specs.find(([k]) => ids[k] === n.id);
      const p = spec?.[5];
      return {
        ...n,
        guards: (p?.guardKeys ?? []).map((k) => ids[k]!),
        ...(p?.requiresKeys ? { requires: p.requiresKeys.map((k) => ids[k]!) } : {}),
      };
    }),
  };
  const objectives: Encounter['objectives'] = [
    {
      id: 'goal-door',
      kind: 'root',
      label: 'Open the Shrine Door',
      rewards: [{ kind: 'lore', title: 'The drowned priests', text: 'They flooded the shrine themselves, to keep something in the deep vault from getting out. The door you opened was the last seal.' }],
    },
    { id: 'goal-pearls', kind: 'open', nodeId: ids.riddle!, label: 'Stop the weeping face', hidden: true, rewards: [{ kind: 'loot', title: 'Two black pearls', text: '100 gp each, and cold as the deep.' }] },
  ];
  return { ...enc, objectives, settings: { ...enc.settings, traceRounds: 20 }, loot: 'The reliquary, and the stair down to the deep vault.' };
}

/** A second demo chamber: scales, statues, shape inlay and pour and fill, behind a riddle door. */
export function demoVault(ruleset: Ruleset): Encounter {
  const rnd = seeded(20261213);
  let enc = createEncounter(ruleset, "Demo: The Alchemist's Vault");
  enc = { ...enc, nodes: enc.nodes.map((n) => ({ ...n, name: 'Laboratory Door', position: { x: 480, y: 0 } })) };
  const ids: Record<string, string> = { entry: enc.nodes[0]!.id };
  const deal = (kind: Parameters<typeof randomBoard>[0], o: Parameters<typeof randomBoard>[2] = {}) => randomBoard(kind, rnd, o);
  const scales = deal('scales', { count: 5 });
  const statues = deal('statues', { count: 4 });
  const pour = deal('pour', { liquid: 'quicksilver' });
  const specs: Spec[] = [
    ['scales', 'directory', 'entry', 0, 160, { name: 'The Assay Scale', tier: 2, content: 'A drawer slides out of the scale\'s base: a pouch of 30 gp in old coin.', puzzle: { kind: 'scales', mode: 'hints', clue: scales.clue, board: scales.board } }],
    ['statues', 'directory', 'entry', 320, 160, { name: 'The Four Founders', tier: 2, puzzle: { kind: 'statues', mode: 'hints', clue: statues.clue, board: statues.board } }],
    ['inlay', 'directory', 'entry', 640, 160, { name: 'The Sealed Altar', tier: 1, puzzle: { kind: 'inlay', mode: 'hints', clue: 'The altar top is cut with a jagged recess. Carved stone pieces lie scattered beside it, each a different shape.', board: deal('inlay', { cols: 5, rows: 5 }).board } }],
    ['pour', 'directory', 'entry', 960, 160, { name: 'The Quicksilver Urns', tier: 3, puzzle: { kind: 'pour', mode: 'hints', clue: pour.clue, board: pour.board } }],
    ['door', 'root', 'entry', 480, 400, {
      name: 'The Vault Door',
      tier: 2,
      requiresKeys: ['scales', 'statues', 'inlay', 'pour'],
      puzzle: { kind: 'riddle', mode: 'hints', clue: 'Etched above the lock: "Lead to gold is what they seek, yet I am what they find. Name me."', answer: 'patience | time' },
    }],
    ['vault', 'data', 'door', 480, 560, { name: 'The Vault', tier: 2, content: 'Shelves of sealed jars: two potions of healing, a potion of fire breath, and the alchemist\'s notebook (the recipe for a philter of love, half burned).' }],
    ['fumes', 'trace', 'entry', 960, 400, { name: 'Choking Fumes', tier: 2, variant: 'custom', content: 'The fumes fill the room. Each creature makes a DC 13 Constitution save at the start of its turn or is poisoned until it reaches fresh air.' }],
  ];
  for (const [key, type, parent, x, y, partial = {}] of specs) {
    const { guardKeys, requiresKeys, ...rest } = partial;
    const r = addNode(enc, type, { ...rest, parentId: ids[parent], position: { x, y }, guards: (guardKeys ?? []).map((k) => ids[k]!) });
    enc = r.encounter;
    ids[key] = r.node.id;
    if (requiresKeys) enc = { ...enc, nodes: enc.nodes.map((n) => (n.id === r.node.id ? { ...n, requires: requiresKeys.map((k) => ids[k]!) } : n)) };
  }
  const objectives: Encounter['objectives'] = [{ id: 'goal-vault', kind: 'root', label: 'Open the Vault Door', rewards: [{ kind: 'loot', title: 'The notebook', text: 'Half the alchemist\'s life\'s work, and the name of the patron who paid for it.' }] }];
  return { ...enc, objectives, settings: { ...enc.settings, traceRounds: 25 }, loot: 'The vault and its shelves of jars.' };
}

/**
 * A demo for the fourth set: arrange (matching and ordering), linked rings and
 * two hands, behind a riddle door. Original content.
 */
export function demoHall(ruleset: Ruleset): Encounter {
  const rnd = seeded(20261220);
  let enc = createEncounter(ruleset, 'Demo: The Hall of Two Hands');
  enc = { ...enc, nodes: enc.nodes.map((n) => ({ ...n, name: 'The Bronze Gate', position: { x: 480, y: 0 } })) };
  const ids: Record<string, string> = { entry: enc.nodes[0]!.id };
  const rings = randomBoard('linked', rnd, { rings: 3, notches: 6 });
  const specs: Spec[] = [
    ['thrones', 'directory', 'entry', 0, 160, {
      name: 'The Four Thrones',
      tier: 2,
      content: 'Each crown blazes as it settles. Behind the last throne, a niche opens on a purse of 40 gp.',
      puzzle: {
        kind: 'arrange',
        mode: 'hints',
        onWrong: 'failure',
        clue: 'Four empty thrones, four crowns on the floor. Carved on the dais: "The warlord wore what he forged. The healer wore what she grew. The miser wore what he hoarded. The poet wore what she saw through."',
        board: {
          tokens: ['Iron crown', 'Crown of thorns', 'Gold crown', 'Glass crown'],
          slots: [
            { label: "The warlord's throne", accept: [0] },
            { label: "The healer's throne", accept: [1] },
            { label: "The miser's throne", accept: [2] },
            { label: "The poet's throne", accept: [3] },
          ],
          check: 'each',
          slotNoun: 'throne',
        },
      },
    }],
    ['banners', 'directory', 'entry', 320, 160, {
      name: 'The Banner Wall',
      tier: 2,
      puzzle: {
        kind: 'arrange',
        mode: 'hints',
        onWrong: 'clock',
        clue: 'Five hooks on the wall, numbered one to five, and six banners in a heap. A plaque: "Hang the banners of the four wars in the order they were fought, and leave one hook bare for the war that never came. The wolf came before the stag. The raven was last. The boar came straight after the wolf. The fifth hook waits." One banner, a white dove, belongs to no war.',
        board: {
          tokens: ['Wolf banner', 'Stag banner', 'Boar banner', 'Raven banner', 'White dove'],
          slots: [
            { label: 'Hook one', accept: [0] },
            { label: 'Hook two', accept: [2] },
            { label: 'Hook three', accept: [1] },
            { label: 'Hook four', accept: [3] },
            { label: 'Hook five', accept: [] },
          ],
          check: 'commit',
          showCount: true,
          slotNoun: 'hook',
        },
      },
    }],
    ['rings', 'directory', 'entry', 640, 160, { name: 'The Wheel Floor', tier: 2, puzzle: { kind: 'linked', mode: 'hints', clue: rings.clue, board: rings.board } }],
    ['hands', 'directory', 'entry', 960, 160, {
      name: 'The Parted Arch',
      tier: 1,
      content: 'The stone hands meet and the arch folds open.',
      puzzle: { kind: 'twin', mode: 'hints', onWrong: 'failure', clue: 'The passage splits around a sealed arch carved as two hands reaching for each other. Each side passage bends out of sight to a bronze lever. Across the arch: "No one opened me alone."', board: { levers: ['The left lever', 'The right lever'], window: 2 } },
    }],
    ['ward', 'shockgrid', 'entry', 1120, 320, { name: 'Lonely Ward', tier: 1, guardKeys: ['hands'], trigger: 'fail', content: 'A lever pulled alone snaps back and the ward bites: DC 13 Wisdom save, 2d6 psychic damage, half on a success.' }],
    ['door', 'root', 'entry', 480, 400, {
      name: 'The Inner Door',
      tier: 2,
      requiresKeys: ['thrones', 'banners', 'rings', 'hands'],
      puzzle: { kind: 'riddle', mode: 'hints', clue: 'Cut over the door: "Two can keep me, one can break me, none can hold me in a hand. What am I?"', answer: 'a promise | an oath | a vow | trust' },
    }],
    ['hall', 'data', 'door', 480, 560, { name: 'The Hall', tier: 2, content: 'Two thrones side by side, and between them a chest: 200 gp, a +1 shield and a pair of rings that each know where the other is.' }],
  ];
  for (const [key, type, parent, x, y, partial = {}] of specs) {
    const { guardKeys, requiresKeys, ...rest } = partial;
    const r = addNode(enc, type, { ...rest, parentId: ids[parent], position: { x, y }, guards: (guardKeys ?? []).map((k) => ids[k]!) });
    enc = r.encounter;
    ids[key] = r.node.id;
    if (requiresKeys) enc = { ...enc, nodes: enc.nodes.map((n) => (n.id === r.node.id ? { ...n, requires: requiresKeys.map((k) => ids[k]!) } : n)) };
  }
  const objectives: Encounter['objectives'] = [{ id: 'goal-hall', kind: 'root', label: 'Open the Inner Door', rewards: [{ kind: 'loot', title: 'The paired rings', text: 'Whoever wears one always knows which way the other lies.' }] }];
  return { ...enc, objectives, settings: { ...enc.settings, traceRounds: 25 }, loot: 'The hall and its chest.' };
}
