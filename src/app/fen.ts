import { randomBoard } from '../engine';
import type { BoardKind, BoardOptions, Rng } from '../engine';
import type { Template } from './templates';

/**
 * Sample chambers for the fen theme: a guided tutorial and three chambers
 * set in a misty marsh of sunken barrows, causeways and stilt-houses. All
 * names and places are original. Boards are dealt from a seed, so each
 * sample is the same every time it is made (and easy to talk through).
 */

const deal = (rnd: Rng, kind: BoardKind, o: BoardOptions = {}) => randomBoard(kind, rnd, o);

/** Statues face one of four ways; the fen's own words for them. */
const FEN_FACING = ['the pole star', 'the dawn', 'the warm south wind', 'the dusk'] as const;

function fenStatues(rnd: Rng, names: string[]) {
  const { board } = deal(rnd, 'statues', { count: names.length });
  const b = { ...(board as { names: string[]; start: number[]; solution: number[] }), names };
  const lines = names.map((nm, i) => `${nm} looks to ${FEN_FACING[b.solution[i]!]}.`);
  return { board: b, clue: lines.join(' ') };
}

function fenScales(rnd: Rng, items: string[]) {
  const { board } = deal(rnd, 'scales', { count: items.length });
  return { ...(board as { weights: number[]; counterweight: number; items: string[] }), items };
}

// ------------------------------------------------------------------ tutorial

export const CHAMBER_TUTORIAL_NAME = 'Tutorial: The Sunken Steps';

/** The chamber tutorial's features. The coach (tutorial.ts) finds them by name. */
export const CHAMBER_TUTORIAL_PARTS = {
  tiles: 'Wall of Masks',
  stones: 'Stepping Stones',
  snare: 'Bog Snare',
  tide: 'The Peat Tide',
  door: 'The Sunken Door',
  cache: "Ferryman's Cache",
} as const;
const T = CHAMBER_TUTORIAL_PARTS;

const tutorial: Template = {
  id: 'fen-tutorial',
  name: CHAMBER_TUTORIAL_NAME,
  tutorial: true,
  group: 'chamber',
  rulesetId: 'dnd5e-dungeon',
  description:
    'A small, forgiving chamber with step-by-step help on the run screen: memory tiles, stepping stones that earn hints, a trap, a rising tide to hold back and a riddle door. Start here.',
  shows: ['Chamber view', 'Memory tiles', 'Hints from checks', 'Pressure plates', 'Doom clock', 'Riddle door', 'Victory goal'],
  face: { name: 'Mossy Stair', x: 480, content: 'Slick stone steps lead down from the reeds into a half-drowned hall. Lantern light shows carvings on every wall.' },
  showDcsToPlayers: true,
  settings: { traceRounds: 30, distractRounds: 3, partyLevel: 1, roundsPerAttempt: 1 },
  specs: (rnd) => [
    ['tiles', 'directory', 'entry', 160, 160, {
      name: T.tiles,
      tier: 0,
      content: 'Behind the last pair, a niche holds an old ferry token stamped with a heron.',
      puzzle: { kind: 'memory', mode: 'hints', clue: 'Eight clay masks hang face to the wall. Every mask has a twin. Turn them two at a time.', board: deal(rnd, 'memory', { cols: 4, rows: 2 }).board },
    }],
    ['stones', 'directory', 'entry', 480, 160, (() => {
      const p = deal(rnd, 'plates', { cols: 4, rows: 4 });
      return { name: T.stones, tier: 1, content: 'You reach the far side with dry boots, more or less.', puzzle: { kind: 'plates', mode: 'hints', onWrong: 'failure', clue: `Carved stones stand out of the black water. ${p.clue}`, board: p.board } };
    })()],
    ['snare', 'shockgrid', 'entry', 640, 320, { name: T.snare, tier: 0, guardKeys: ['stones'], trigger: 'fail', content: 'A loop of root and rope yanks a foot into the mud. Nothing worse than wet and embarrassed.' }],
    ['tide', 'trace', 'entry', 0, 320, { name: T.tide, tier: 1, variant: 'custom', content: 'The peat-black water reaches the door and seals it until low tide. Come back tomorrow.' }],
    ['door', 'root', 'entry', 320, 320, {
      name: T.door,
      tier: 1,
      requiresKeys: ['tiles', 'stones'],
      content: 'The door grinds open on a dry stair going up.',
      puzzle: { kind: 'riddle', mode: 'hints', clue: 'Carved over the door, under a heron with spread wings: "I stand in the water all day and never drown. I fish without a line. Name me and pass."', answer: 'heron | a heron | the heron' },
    }],
    ['cache', 'data', 'door', 320, 480, { name: T.cache, tier: 0, content: 'A ferryman\'s strongbox: 15 gp, a dry lantern and a map of the causeways with one path marked "safe".' }],
  ],
  objectives: [
    ['root', undefined, 'Open the Sunken Door', [
      { kind: 'loot', title: 'The ferryman\'s cache', text: '15 gp, a lantern that never quite goes out, and a map of the causeways.' },
      { kind: 'lore', title: 'The heron folk', text: 'Whoever built this hall honoured the heron. There will be more of their work deeper in the fen.' },
    ]],
  ],
  loot: 'The ferryman\'s cache and the dry stair up.',
};

// ------------------------------------------------------------------ samples

const barrow: Template = {
  id: 'fen-barrow',
  name: 'Sample: The Barrow of the Heron King',
  group: 'chamber',
  rulesetId: 'dnd5e-dungeon',
  description:
    'A burial mound sinking into the fen. Turn the four wardens, match the grave masks, wake the bog-oak bells and answer the king\'s riddle before the barrow floods. A glyph guards the coffin.',
  shows: ['Statues', 'Memory tiles', 'Bell pulls', 'Riddle door', 'Glyph of Warding', 'Doom clock', 'Secret goal'],
  face: { name: 'Barrow Mouth', x: 480, content: 'A low stone doorway in a grass mound, half under water. Reeds grow out of the lintel.' },
  settings: { traceRounds: 24, distractRounds: 2, partyLevel: 4 },
  specs: (rnd) => {
    const st = fenStatues(rnd, ['The Heron', 'The Eel', 'The Toad', 'The Otter']);
    return [
      ['wardens', 'directory', 'entry', 0, 160, { name: 'The Four Wardens', tier: 2, puzzle: { kind: 'statues', mode: 'hints', clue: `Four mossy wardens stand on turning plinths around the burial chamber. A verse is scratched on the threshold: "${st.clue}"`, board: st.board } }],
      ['masks', 'directory', 'entry', 320, 160, { name: 'The Grave Masks', tier: 1, content: 'The last mask comes away in your hand: under it, a silver torc (60 gp).', puzzle: { kind: 'memory', mode: 'hints', clue: 'Twelve bark masks are nailed to the wall, face in. The barrow folk buried each mourner\'s mask beside its twin.', board: deal(rnd, 'memory', { cols: 4, rows: 3 }).board } }],
      ['bells', 'directory', 'entry', 640, 160, { name: 'Bog-Oak Bells', tier: 2, puzzle: { kind: 'bells', mode: 'hints', clue: 'Seven black-oak bells hang in a ring from the roof roots. Pull one and it swings with both its neighbours: a silent bell rings, a ringing one falls still. "When all seven mourn together, the king will hear."', board: deal(rnd, 'bells', { layout: 'ring' }).board } }],
      ['door', 'root', 'entry', 320, 400, {
        name: 'The King\'s Door',
        tier: 2,
        requiresKeys: ['wardens', 'masks', 'bells'],
        content: 'The slab sinks into the mud and the burial chamber breathes out cold air.',
        puzzle: { kind: 'riddle', mode: 'hints', clue: 'A carved heron king holds out an empty bowl. "I am always coming and never arrive. The fen waits on me and the drowned dream of me. What am I?"', answer: 'tomorrow | low tide | the tide' },
      }],
      ['coffin', 'data', 'door', 320, 560, {
        name: 'The Heron King\'s Coffin',
        tier: 2,
        content: 'A bog-oak coffin. Inside, the king lies wrapped in reeds with a +1 spear across his chest and a heron-feather cloak (cloak of protection).',
        ward: { kind: 'glyph', power: 'glyph-of-warding', name: 'Glyph of Warding', level: 3, dc: 15, effect: 'damage', damage: '5d8', damageType: 'cold', save: 'Dexterity', school: 'abjuration', note: 'A glyph cut into the lid, filled with silt. Cold, not fire: the fen does not burn.' },
      }],
      ['tally', 'data', 'masks', 160, 320, { name: 'Mourners\' Tally', tier: 0, locked: false, content: 'Scratched on a slate: the names of twelve mourners, and below them, "the tide answers the king".' }],
      ['flood', 'trace', 'entry', 960, 400, { name: 'The Barrow Floods', tier: 2, variant: 'custom', content: 'The water closes over the mound. Everyone inside must swim for the entrance (Strength (Athletics) DC 12 each round) or start drowning.' }],
      ['spikes', 'shockgrid', 'entry', 640, 400, { name: 'Bone Spikes', tier: 2, guardKeys: ['wardens'], trigger: 'fail5', content: 'Sharpened bones spring up through the mud floor.' }],
    ];
  },
  objectives: [
    ['root', undefined, 'Open the King\'s Door', [{ kind: 'lore', title: 'The heron king', text: 'He drowned his own barrow so no tomb robber could reach it. He did not count on the tide going out.' }]],
    ['open', 'coffin', 'Take the heron-feather cloak', [{ kind: 'loot', title: 'Heron-feather cloak', text: 'A cloak of protection. In fog it makes you hard to see (advantage on Stealth in mist).' }], true],
  ],
  loot: 'The king\'s grave goods.',
};

const causeway: Template = {
  id: 'fen-causeway',
  name: 'Sample: The Lantern Causeway',
  group: 'chamber',
  rulesetId: 'dnd5e-dungeon',
  description:
    'A drowned watch-hall on a stone causeway. Turn the lantern lenses to light the beacons, drain the sluices, and cross the safe stones while fog rolls in. Uses the fen complications deck.',
  shows: ['Mirrors and beams', 'Channels', 'Pressure plates', 'Complications deck', 'Doom clock'],
  face: { name: 'Causeway Gate', x: 480, content: 'A gatehouse at the end of a stone causeway, lanterns hanging dead on iron hooks.' },
  settings: { traceRounds: 20, distractRounds: 2, partyLevel: 5 },
  extras: { complications: { every: 3 } },
  specs: (rnd) => {
    const plates = deal(rnd, 'plates', { cols: 5, rows: 5 });
    return [
      ['lenses', 'directory', 'entry', 0, 160, { name: 'The Lantern Lenses', tier: 3, content: 'Every beacon burns green. Far out on the fen, something answers with a light of its own.', puzzle: { kind: 'mirrors', mode: 'hints', clue: 'A great storm-lantern burns at one end of the hall. Polished horn lenses stand on pivots between it and three cold beacons. Two jars of lamp oil sit where the keeper left them: keep the beam off them.', board: deal(rnd, 'mirrors', { cols: 6, rows: 5 }).board } }],
      ['sluices', 'directory', 'entry', 320, 160, { name: 'The Sluice Floor', tier: 2, content: 'The water drains away with a gurgle and the lower door is clear.', puzzle: { kind: 'channels', mode: 'hints', clue: 'Bog water pours from a carved fish mouth onto a floor of turning stones. A drain waits across the hall, a sluice lever beside the spout.', board: deal(rnd, 'channels', { cols: 5, rows: 4, fluid: 'water' }).board } }],
      ['stones', 'directory', 'entry', 640, 160, { name: 'The Safe Stones', tier: 2, puzzle: { kind: 'plates', mode: 'hints', clue: `The causeway breaks into a field of carved stepping stones over deep water. ${plates.clue}`, board: plates.board } }],
      ['eels', 'shockgrid', 'entry', 800, 320, { name: 'Eel Pit', tier: 2, guardKeys: ['stones'], trigger: 'fail', content: 'A misstep drops you into water thick with biting eels.' }],
      ['watch', 'root', 'entry', 320, 400, { name: 'The Watch Door', tier: 2, requiresKeys: ['lenses', 'sluices', 'stones'], content: 'The door swings out over the far causeway. The fog parts in front of you.' }],
      ['ledger', 'data', 'watch', 320, 560, { name: 'Keeper\'s Ledger', tier: 0, content: 'The last entry: "Lights on the water again. Not ours. I am going out to look."' }],
      ['fog', 'trace', 'entry', 960, 400, { name: 'The Fog Comes In', tier: 2, variant: 'custom', content: 'The fog swallows the causeway. Until it lifts, every check out here has disadvantage, and something in it is hunting.' }],
    ];
  },
  objectives: [
    ['root', undefined, 'Get through the Watch Door', [{ kind: 'intel', title: 'Lights on the water', text: 'The keeper went out after false lights. Will-o\'-wisps hunt this stretch of fen, and they like lanterns.' }]],
    ['open', 'lenses', 'Light the beacons', [{ kind: 'note', title: 'The beacons are lit', text: 'Anyone on the causeway can find their way back tonight.' }], true],
  ],
  loot: 'The way across the causeway.',
};

const stilthouse: Template = {
  id: 'fen-stilthouse',
  name: 'Sample: The Bog Witch\'s Stilt-House',
  group: 'chamber',
  rulesetId: 'dnd5e-dungeon',
  description:
    'A hag\'s hut on stilts over the water, full of little locks and riddles: weigh her charms, measure her brew, fit her charm board and slide her seal true. Planning first, then a race against her return.',
  shows: ['Scales', 'Pour and fill', 'Shape inlay', 'Sliding tile seal', 'Heist planning', 'Doom clock'],
  face: { name: 'Ladder and Trapdoor', x: 480, content: 'A rope ladder up to a trapdoor in a hut on crooked stilts. Bones and bottles clink on strings in the wind.' },
  settings: { traceRounds: 18, distractRounds: 2, partyLevel: 3 },
  extras: { planning: { rolls: 3, dc: 12 } },
  specs: (rnd) => {
    const scales = fenScales(rnd, ['pickled toad', 'eel-skin purse', 'jar of leeches', 'bog-iron nail', 'heron skull']);
    const pour = deal(rnd, 'pour', { liquid: 'water' });
    const seal = deal(rnd, 'mural', { size: 3 });
    return [
      ['scales', 'directory', 'entry', 0, 160, { name: 'The Charm Scale', tier: 2, content: 'The scale tilts true and a drawer pops open: a pouch of 25 gp and a vial of antitoxin.', puzzle: { kind: 'scales', mode: 'hints', clue: `A crooked brass scale. One pan holds a stone wrapped in hair; the other is empty. Beside it, on a shelf: ${scales.items.join(', ')}. Balance it, then lock it.`, board: scales } }],
      ['brew', 'directory', 'entry', 320, 160, { name: 'The Witch\'s Measures', tier: 2, puzzle: { kind: 'pour', mode: 'hints', clue: `Clay jugs of marsh water by a bubbling cauldron. ${pour.clue}`, board: pour.board } }],
      ['charms', 'directory', 'entry', 640, 160, { name: 'The Charm Board', tier: 1, content: 'With the last charm in place, the board swings aside: a hollow in the wall holds a bundle of letters.', puzzle: { kind: 'inlay', mode: 'hints', clue: 'A board of carved driftwood has a jagged hollow in it. Bone and wood charms lie scattered on the floor, each a different shape.', board: deal(rnd, 'inlay', { cols: 4, rows: 4 }).board } }],
      ['mural', 'directory', 'entry', 960, 160, { name: 'The Toad Seal', tier: 2, puzzle: { kind: 'mural', mode: 'hints', clue: 'A painted seal on the witch\'s chest, cut into sliding squares and scrambled. Set it whole.', board: { ...(seal.board as object), picture: 2 } as never } }],
      ['chest', 'root', 'entry', 480, 400, { name: 'The Witch\'s Chest', tier: 2, requiresKeys: ['scales', 'brew', 'mural'], content: 'The chest opens with a sigh of marsh air.' }],
      ['hoard', 'data', 'chest', 480, 560, { name: 'Hag\'s Hoard', tier: 1, content: 'Three potions of healing (one is actually a potion of poison; DC 13 Medicine to tell), a wand of fog cloud (7 charges) and a bag of teeth.' }],
      ['letters', 'data', 'charms', 640, 320, { name: 'Bundle of Letters', tier: 0, content: 'Letters from a lord in the dry country, paying for curses on his neighbours\' crops.' }],
      ['return', 'trace', 'entry', 960, 400, { name: 'The Witch Returns', tier: 3, variant: 'custom', content: 'A shape poles a punt out of the fog. The witch is home, and she is not pleased.' }],
      ['hex', 'feedback', 'entry', 160, 320, { name: 'Hex-Bottle', tier: 2, guardKeys: ['brew'], trigger: 'fail5', content: 'A bottle on a string bursts: everyone nearby makes a DC 13 Wisdom save or is frightened for 1 minute.' }],
    ];
  },
  objectives: [
    ['root', undefined, 'Open the witch\'s chest', [{ kind: 'loot', title: 'The hoard', text: 'Potions, a wand of fog cloud, and a bag of teeth nobody wants to ask about.' }]],
    ['open', 'letters', 'Find out who paid for the curses', [{ kind: 'lore', title: 'The paymaster', text: 'A lord in the dry country has been paying for curses on his neighbours.' }], true],
  ],
  loot: 'The witch\'s hoard, and her letters.',
};

const ferrymansRest: Template = {
  id: 'fen-ferry',
  name: "Sample: The Ferryman's Rest",
  group: 'chamber',
  rulesetId: 'dnd5e-dungeon',
  description:
    'An inn on stilts where the fen ferry ties up. Get the cargo across without anything eating anything, read the picture in the reed screen, and beat the drowned ferryman at his game of stones. Uses the fen complications deck.',
  shows: ['Ferry crossing', 'Reed lattice', "Hag's stones", 'Riddle door', 'Complications deck', 'Doom clock'],
  face: { name: 'The Landing Stage', x: 480, content: 'A rotten jetty, a lantern on a pole, and a punt tied up below an inn on stilts. The windows are dark.' },
  settings: { traceRounds: 22, distractRounds: 2, partyLevel: 3 },
  extras: { complications: { every: 4 } },
  specs: (rnd) => {
    const ferry = deal(rnd, 'ferry', { count: 4 });
    const stones = deal(rnd, 'stones', { piles: 3 });
    const st = stones.board as { opponent: string };
    st.opponent = 'The drowned ferryman';
    return [
      ['ferry', 'directory', 'entry', 0, 160, { name: 'The Punt', tier: 2, content: 'Everything reaches the inn side whole. The innkeeper\'s cat looks unimpressed.', puzzle: { kind: 'ferry', mode: 'hints', clue: (ferry.clue), board: ferry.board } }],
      ['screen', 'directory', 'entry', 320, 160, { name: 'The Reed Screen', tier: 1, content: 'Behind the screen, a bolt-hole with a purse of 20 gp and a key carved with a heron.', puzzle: { kind: 'weave', mode: 'hints', clue: 'A screen of woven reeds hides the back door, its knots cut with numbers along the top and side. Push reeds through until every row and column matches its knots, and the screen will show its picture.', board: deal(rnd, 'weave', { picture: 0 }).board } }],
      ['stones', 'directory', 'entry', 640, 160, { name: "The Ferryman's Game", tier: 2, content: 'The ferryman sighs like a drain and fades. On the table where he sat lies his ferry token.', puzzle: { kind: 'stones', mode: 'hints', clue: `A grey, dripping ferryman sits at a table with three piles of stones (${(stones.board as { piles: number[] }).piles.join(', ')}). "Fare's a game," he says. "You first. Take as many as you like from one pile. Whoever takes the last stone wins."`, board: stones.board } }],
      ['door', 'root', 'entry', 320, 400, {
        name: 'The Inn Door',
        tier: 2,
        requiresKeys: ['ferry', 'screen', 'stones'],
        content: 'The door swings in on a warm common room, the fire still lit and nobody home.',
        puzzle: { kind: 'riddle', mode: 'hints', clue: 'Burned into the door: "I carry everyone and go nowhere. Pay me and I take you away; forget me and I keep you. What am I?"', answer: 'ferry | the ferry | a ferry | river | the river' },
      }],
      ['common', 'data', 'door', 320, 560, { name: 'The Common Room', tier: 1, content: 'The ledger behind the bar: the ferryman drowned with the fares of a whole year in his coat. The coat is still in the reeds somewhere.' }],
      ['mist', 'trace', 'entry', 960, 400, { name: 'The Mist Rises', tier: 2, variant: 'custom', content: 'The mist comes up off the water and the lights go out on the far bank. Whatever is out there can see you now.' }],
    ];
  },
  objectives: [
    ['root', undefined, 'Get into the inn', [{ kind: 'loot', title: 'A warm fire', text: 'Somewhere dry to take a long rest, and the inn\'s larder.' }]],
    ['open', 'stones', "Win the ferryman's token", [{ kind: 'note', title: "The ferryman's token", text: 'Show it on any fen punt and the ride is free.' }], true],
  ],
  loot: 'The inn, for the night.',
};

export const FEN_TEMPLATES: Template[] = [tutorial, barrow, causeway, stilthouse, ferrymansRest];
