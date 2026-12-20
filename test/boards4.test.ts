import { describe, expect, it } from 'vitest';
import { addNode, applyAction, arrangeSolution, boardProblems, buildView, createEncounter, linkedSolution, randomBoard, readPuzzle, startSession } from '../src/engine';
import type { ArrangeSpec, ArrangeView, Encounter, LinkedSpec, LinkedView, Puzzle, Session, TwinView } from '../src/engine';
import { dnd5eDungeon as rs } from '../src/rulesets/dnd5e-dungeon';

function seeded(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 1_000_000) / 1_000_000;
  };
}

function chamber(puzzle: Puzzle, players = 1) {
  let enc: Encounter = createEncounter(rs, 'Chamber');
  const r = addNode(enc, 'directory', { name: 'Puzzle', tier: 1, puzzle });
  enc = r.encounter;
  let s = startSession(enc, rs);
  for (let i = 0; i < players; i++) s = applyAction(enc, s, rs, { type: 'gmAddHacker', name: `P${i}` }, { role: 'gm' });
  const ids = Object.keys(s.hackers);
  return { enc, id: r.node.id, s, a: ids[0]!, b: ids[1] };
}
const move = (enc: Encounter, s: Session, id: string, m: unknown, actor: string, now?: number) =>
  applyAction(enc, s, rs, { type: 'puzzleMove', nodeId: id, move: m }, { role: 'hacker', actor, now });
const view = (enc: Encounter, s: Session, id: string) => buildView(enc, s, rs, {}).nodes.find((n) => n.id === id)!.puzzle!;
const opened = (s: Session, id: string) => !!s.nodes[id]?.puzzleSolved || !!s.nodes[id]?.unlocked;

/** Four banners into four numbered plaques: an order puzzle. */
const order: ArrangeSpec = {
  tokens: ['North', 'East', 'South', 'West'],
  slots: [
    { label: 'Year one', accept: [2] },
    { label: 'Year two', accept: [0] },
    { label: 'Year three', accept: [3] },
    { label: 'Year four', accept: [1] },
  ],
  check: 'commit',
  showCount: true,
};

describe('arrange', () => {
  it('finds an arrangement, honouring each piece once, decoys and empty slots', () => {
    expect(arrangeSolution(order)).toEqual([2, 0, 3, 1]);
    const road: ArrangeSpec = {
      tokens: ['Oil', 'Harpoon', 'Chains', 'Stakes', 'Bell'],
      slots: [{ label: '1', accept: [0] }, { label: '2', accept: [1] }, { label: '3', accept: [2] }, { label: '4', accept: [3] }, { label: '5', accept: [] }],
      check: 'commit',
    };
    expect(arrangeSolution(road)).toEqual([0, 1, 2, 3, null]);
    // Two slots that both only take piece 0 cannot both be right without reuse.
    const clash: ArrangeSpec = { tokens: ['A', 'B'], slots: [{ label: 'x', accept: [0] }, { label: 'y', accept: [0] }], check: 'commit' };
    expect(arrangeSolution(clash)).toBeNull();
    expect(arrangeSolution({ ...clash, reuse: true })).toEqual([0, 0]);
    expect(arrangeSolution({ ...clash, need: 1 })).not.toBeNull();
    expect(boardProblems({ kind: 'arrange', mode: 'and', clue: '', board: clash })).toHaveLength(1);
  });

  it('commit: a wrong order costs an attempt and says how many were right; the right one opens', () => {
    const { enc, id, a, s: s0 } = chamber({ kind: 'arrange', mode: 'and', clue: 'Order the conquests', board: order, onWrong: 'failure' });
    let s = s0;
    ['North', 'South', 'West', 'East'].forEach((t, slot) => (s = move(enc, s, id, { slot, token: order.tokens.indexOf(t) }, a)));
    s = move(enc, s, id, { commit: true }, a);
    expect(s.failures).toBe(1);
    expect((view(enc, s, id).board as ArrangeView).lastRight).toBe(2);
    // Moving a piece that is already placed takes it out of its old slot.
    s = move(enc, s, id, { slot: 0, token: 2 }, a);
    expect((view(enc, s, id).board as ArrangeView).placed).toEqual([2, null, 3, 1]);
    s = move(enc, s, id, { slot: 1, token: 0 }, a);
    s = move(enc, s, id, { commit: true }, a);
    expect(opened(s, id)).toBe(true);
  });

  it('each: a right piece locks, a wrong one bounces back, and an empty slot needs nothing', () => {
    const doors: ArrangeSpec = { tokens: ['Crown door', 'Chain door', 'Veil door', 'Dagger door'], slots: [{ label: 'the way out', accept: [0] }], check: 'each' };
    const { enc, id, a, s: s0 } = chamber({ kind: 'arrange', mode: 'and', clue: 'Pick a door', board: doors, onWrong: 'failure' });
    let s = move(enc, s0, id, { slot: 0, token: 3 }, a);
    expect(s.failures).toBe(1);
    expect((view(enc, s, id).board as ArrangeView).placed).toEqual([null]);
    s = move(enc, s, id, { slot: 0, token: 0 }, a);
    expect(opened(s, id)).toBe(true);
  });

  it('evidence: reused pieces, several right answers per slot, and a pass mark', () => {
    const trial: ArrangeSpec = {
      tokens: ['Register', 'Letters', 'Silk', 'Wound'],
      slots: [
        { label: 'Never met her', accept: [0, 1] },
        { label: 'Home all night', accept: [0, 1] },
        { label: 'No uniform', accept: [2, 1] },
        { label: 'No wizard', accept: [3] },
      ],
      check: 'commit',
      need: 3,
      reuse: true,
    };
    const { enc, id, a, s: s0 } = chamber({ kind: 'arrange', mode: 'and', clue: 'Answer each lie', board: trial });
    let s = move(enc, s0, id, { slot: 0, token: 1 }, a);
    s = move(enc, s, id, { slot: 1, token: 1 }, a);
    s = move(enc, s, id, { slot: 2, token: 1 }, a);
    s = move(enc, s, id, { commit: true }, a);
    expect(opened(s, id)).toBe(true);
  });

  it('hints lock right pieces in, never all of them, and survive a reload of the design', () => {
    const p: Puzzle = { kind: 'arrange', mode: 'hints', clue: 'Order', board: order };
    const { enc, id, s: s0 } = chamber(p);
    let s = s0;
    s = { ...s, nodes: { ...s.nodes, [id]: { ...s.nodes[id]!, hints: 9 } } };
    const b = view(enc, s, id).board as ArrangeView;
    expect(b.locked.filter(Boolean)).toHaveLength(3);
    expect(readPuzzle(JSON.parse(JSON.stringify(p)))?.board).toMatchObject(p.board!);
  });

  it('the editor sample is a valid board', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const { board } = randomBoard('arrange', seeded(seed));
      expect(boardProblems({ kind: 'arrange', mode: 'and', clue: '', board })).toEqual([]);
    }
  });
});

describe('linked rings', () => {
  /** Three rings of six; each lever turns two. */
  const rings: LinkedSpec = {
    notches: 6,
    rings: ['Outer', 'Middle', 'Inner'],
    levers: [
      { name: 'Tides', turns: [0, 1] },
      { name: 'Currents', turns: [1, 2] },
      { name: 'Depths', turns: [2, 0] },
    ],
    start: [3, 5, 2],
  };

  it('finds the shortest set of pulls', () => {
    const sol = linkedSolution(rings, rings.start)!;
    expect(sol).toHaveLength(4);
    expect(sol.filter((l) => l === 2)).toHaveLength(3);
    expect(sol.filter((l) => l === 1)).toHaveLength(1);
  });

  it('pulling the right levers opens it; a move limit turns extra pulls into wrong moves', () => {
    const { enc, id, a, s: s0 } = chamber({ kind: 'linked', mode: 'and', clue: '', board: { ...rings, moveLimit: 1 }, onWrong: 'failure' });
    let s = move(enc, s0, id, { lever: 2 }, a);
    expect((view(enc, s, id).board as LinkedView).pos).toEqual([4, 5, 3]);
    s = move(enc, s, id, { lever: 2 }, a);
    expect(s.failures).toBe(1);
    s = move(enc, s, id, { lever: 2 }, a);
    s = move(enc, s, id, { lever: 1 }, a);
    expect(opened(s, id)).toBe(true);
  });

  it('deals solvable rings, and catches an unsolvable design', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { board } = randomBoard('linked', seeded(seed), { rings: 3 });
      expect(boardProblems({ kind: 'linked', mode: 'and', clue: '', board })).toEqual([]);
    }
    // One lever turning both rings can never fix rings that start apart.
    const stuck: LinkedSpec = { notches: 4, rings: ['A', 'B'], levers: [{ name: 'L', turns: [0, 1] }], start: [1, 2] };
    expect(boardProblems({ kind: 'linked', mode: 'and', clue: '', board: stuck })).toEqual(['No set of pulls brings every mark to the top.']);
  });
});

describe('two hands', () => {
  const twin = { levers: ['Left hand', 'Right hand'] as [string, string], window: 1 };

  it('opens when two players pull both levers in time', () => {
    const { enc, id, a, b, s: s0 } = chamber({ kind: 'twin', mode: 'and', clue: '', board: twin }, 2);
    let s = move(enc, s0, id, { lever: 0 }, a, 10_000);
    expect((view(enc, s, id).board as TwinView).waiting).toBe(0);
    s = move(enc, s, id, { lever: 1 }, b!, 10_600);
    expect(opened(s, id)).toBe(true);
  });

  it('one player cannot pull both unless the design allows it', () => {
    const { enc, id, a, s: s0 } = chamber({ kind: 'twin', mode: 'and', clue: '', board: twin }, 2);
    let s = move(enc, s0, id, { lever: 0 }, a, 10_000);
    s = move(enc, s, id, { lever: 1 }, a, 10_300);
    expect(opened(s, id)).toBe(false);
    const solo = chamber({ kind: 'twin', mode: 'and', clue: '', board: { ...twin, sameHand: true } });
    let t = move(solo.enc, solo.s, solo.id, { lever: 0 }, solo.a, 10_000);
    t = move(solo.enc, t, solo.id, { lever: 1 }, solo.a, 10_300);
    expect(opened(t, solo.id)).toBe(true);
  });

  it('a pull left alone too long counts as a wrong move when the next pull comes', () => {
    const { enc, id, a, b, s: s0 } = chamber({ kind: 'twin', mode: 'and', clue: '', board: twin, onWrong: 'failure' }, 2);
    let s = move(enc, s0, id, { lever: 0 }, a, 10_000);
    s = move(enc, s, id, { lever: 1 }, b!, 12_000);
    expect(opened(s, id)).toBe(false);
    expect(s.failures).toBe(1);
    expect((view(enc, s, id).board as TwinView).lone).toBe(1);
  });
});
