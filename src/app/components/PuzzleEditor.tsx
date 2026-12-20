import { useEffect, useState } from 'react';
import { ELEMENTS, arrangeSolution, linkedSolution, MURAL_PICTURES, PLATE_GLYPHS, WEAVE_PICTURES, PUZZLE_KINDS, PUZZLE_MODES, RIDDLES, WRONG_COSTS, isBoardKind, puzzleProblems, randomBoard, randomPuzzle, scrambleTiles, wrongCost } from '../../engine';
import type { ArrangeSpec, BoardKind, BoardOptions, LinkedSpec, Puzzle, PuzzleKind, TwinSpec } from '../../engine';
import { RuneGlyph, answerText } from './PuzzlePanel';

/** Editor for a part's puzzle: kind, how it combines with the check, the clue and the answer. */
export function PuzzleEditor({ puzzle, arcane = true, onChange }: { puzzle: Puzzle | undefined; /** Magical part: start with a rune puzzle, otherwise a lever lock. */ arcane?: boolean; onChange(p: Puzzle | undefined): void }) {
  if (!puzzle) {
    return (
      <label className="check" title="Players must solve a puzzle as well as (or instead of) making the check">
        <input type="checkbox" checked={false} onChange={() => onChange(randomPuzzle(arcane ? 'runes' : 'memory', arcane ? 'and' : 'hints'))} /> Add a puzzle
      </label>
    );
  }
  const problems = puzzleProblems(puzzle);
  const set = (patch: Partial<Puzzle>) => onChange({ ...puzzle, ...patch });
  const board = isBoardKind(puzzle.kind);
  const numbered = !board && puzzle.kind !== 'riddle' && puzzle.kind !== 'elements' && puzzle.kind !== 'tiles';
  return (
    <fieldset className="puzzle-edit">
      <legend>
        <label className="check">
          <input type="checkbox" checked onChange={() => onChange(undefined)} /> Puzzle
        </label>
      </legend>
      <label className="field">
        Kind
        <select
          value={puzzle.kind}
          onChange={(e) => {
            const kind = e.target.value as PuzzleKind;
            // Chamber puzzles open by themselves; checks give hints. Lock puzzles keep the mode they had.
            onChange(randomPuzzle(kind, isBoardKind(kind) ? 'hints' : puzzle.mode === 'hints' && board ? 'and' : puzzle.mode));
          }}
        >
          {(['chamber', 'arcane', 'mechanical'] as const).map((group) => (
            <optgroup key={group} label={group === 'chamber' ? 'Chamber puzzles (the party works a shared board)' : group === 'arcane' ? 'Arcane locks (cannot be forced)' : 'Mechanical locks'}>
              {PUZZLE_KINDS.filter((k) => k.group === group).map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <span className="hint">{PUZZLE_KINDS.find((k) => k.id === puzzle.kind)?.help}</span>
      </label>
      <label className="field">
        With the check
        <select value={puzzle.mode} onChange={(e) => set({ mode: e.target.value as Puzzle['mode'] })}>
          {PUZZLE_MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <span className="hint">{PUZZLE_MODES.find((m) => m.id === puzzle.mode)?.help}</span>
      </label>
      <label className="field">
        {puzzle.kind === 'riddle' ? 'Riddle' : 'Clue or inscription'} <span className="hint">(players see this)</span>
        <textarea rows={3} value={puzzle.clue} onChange={(e) => set({ clue: e.target.value })} />
      </label>
      {board && <BoardOptionsEditor puzzle={puzzle} onChange={onChange} />}
      {board && (
        <label className="field">
          A wrong move costs
          <select value={wrongCost(puzzle)} onChange={(e) => set({ onWrong: e.target.value as Puzzle['onWrong'] })}>
            {WRONG_COSTS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.label}
              </option>
            ))}
          </select>
          <span className="hint">{WRONG_COSTS.find((w) => w.id === wrongCost(puzzle))?.help} Hint check: {PUZZLE_KINDS.find((k) => k.id === puzzle.kind)?.hintCheck}.</span>
        </label>
      )}
      {numbered && <NumberList puzzle={puzzle} onChange={(sequence) => set({ sequence })} />}
      {puzzle.kind === 'riddle' && (
        <label className="field">
          From the riddle book
          <select
            value=""
            onChange={(e) => {
              const r = RIDDLES[Number(e.target.value)];
              if (r) set({ clue: r.clue, answer: r.answer });
            }}
          >
            <option value="">Pick a riddle…</option>
            {RIDDLES.map((r, i) => (
              <option key={i} value={i}>
                {r.answer}: {r.clue.slice(0, 60)}
                {r.clue.length > 60 ? '…' : ''}
              </option>
            ))}
          </select>
        </label>
      )}
      {puzzle.kind === 'tiles' && (
        <div className="field">
          Seal scramble <span className="hint">(the solution is worked out for you)</span>
          <div className="btn-row">
            {[6, 14, 24].map((n) => (
              <button key={n} type="button" className="btn btn--small" onClick={() => set(toTiles(scrambleTiles(n)))}>
                New scramble ({n <= 6 ? 'easy' : n <= 14 ? 'fair' : 'hard'})
              </button>
            ))}
          </div>
          <span className="hint">Slides needed: about {(puzzle.sequence ?? []).length}. Each hint shows the next tile to slide.</span>
        </div>
      )}
      {puzzle.kind === 'riddle' && (
        <label className="field">
          Answer <span className="hint">(several allowed, split by | ; hints spell out the first)</span>
          <input value={puzzle.answer ?? ''} autoComplete="off" onChange={(e) => set({ answer: e.target.value })} />
        </label>
      )}
      {puzzle.kind === 'elements' && (
        <div className="field">
          Sockets
          <div className="btn-row">
            {(puzzle.sockets ?? []).map((el, i) => (
              <select key={i} value={el} aria-label={`Socket ${i + 1}`} onChange={(e) => set({ sockets: (puzzle.sockets ?? []).map((x, j) => (j === i ? e.target.value : x)) })}>
                {ELEMENTS.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            ))}
            <button type="button" className="btn btn--small" disabled={(puzzle.sockets ?? []).length >= 6} onClick={() => set({ sockets: [...(puzzle.sockets ?? []), 'fire'] })}>
              + socket
            </button>
            <button type="button" className="btn btn--small" disabled={(puzzle.sockets ?? []).length <= 1} onClick={() => set({ sockets: (puzzle.sockets ?? []).slice(0, -1) })}>
              − socket
            </button>
          </div>
        </div>
      )}
      {!board && <p className="hint">Answer: {answerText(puzzle)}</p>}
      {numbered && (
        <button type="button" className="btn btn--small" onClick={() => onChange({ ...randomPuzzle(puzzle.kind, puzzle.mode), clue: puzzle.clue })}>
          New random answer
        </button>
      )}
      {problems.map((p) => (
        <p key={p} className="banner banner--error">
          {p}
        </p>
      ))}
    </fieldset>
  );
}

/** Size and flavour of a chamber puzzle. Every change deals a fresh, solvable board. */
function BoardOptionsEditor({ puzzle, onChange }: { puzzle: Puzzle; onChange(p: Puzzle): void }) {
  if (puzzle.kind === 'arrange') return <ArrangeEditor puzzle={puzzle} onChange={onChange} />;
  if (puzzle.kind === 'linked') return <LinkedEditor puzzle={puzzle} onChange={onChange} />;
  if (puzzle.kind === 'twin') return <TwinEditor puzzle={puzzle} onChange={onChange} />;
  return <DealtBoardEditor puzzle={puzzle} onChange={onChange} />;
}

function DealtBoardEditor({ puzzle, onChange }: { puzzle: Puzzle; onChange(p: Puzzle): void }) {
  const kind = puzzle.kind as BoardKind;
  const b = (puzzle.board ?? {}) as unknown as Record<string, unknown>;
  const deal = (o: BoardOptions, keep: Record<string, unknown> = {}) => {
    const fresh = randomBoard(kind, Math.random, o);
    onChange({ ...puzzle, ...(['plates', 'scales', 'statues', 'pour', 'ferry', 'stones'].includes(kind) ? { clue: fresh.clue } : {}), board: { ...fresh.board, ...keep } as Puzzle['board'] });
  };
  const current: BoardOptions = {
    cols: b.cols as number | undefined,
    rows: b.rows as number | undefined,
    size: b.size as number | undefined,
    length: Array.isArray(b.sequence) ? b.sequence.length : undefined,
    fluid: b.fluid as BoardOptions['fluid'],
    layout: b.layout as BoardOptions['layout'],
    count: Array.isArray(b.weights) ? b.weights.length : Array.isArray(b.solution) && kind === 'statues' ? b.solution.length : undefined,
    liquid: b.liquid as BoardOptions['liquid'],
    spring: b.spring as boolean | undefined,
    ...(kind === 'ferry' ? { count: Array.isArray(b.items) ? b.items.length : 3, seats: b.seats as number } : {}),
    ...(kind === 'stones' ? { piles: Array.isArray(b.piles) ? b.piles.length : 2, maxTake: b.maxTake as number, lastWins: b.lastWins as boolean } : {}),
  };
  const weavePic = WEAVE_PICTURES.findIndex((w) => w.name === b.picture);
  const num = (label: string, key: keyof BoardOptions, min: number, max: number) => (
    <label className="field field--inline">
      {label}
      <input type="number" min={min} max={max} value={Number(current[key] ?? min)} onChange={(e) => deal({ ...current, [key]: Math.max(min, Math.min(max, Math.trunc(Number(e.target.value)) || min)) })} />
    </label>
  );
  return (
    <div className="field">
      <div className="btn-row">
        {kind === 'memory' && (
          <>
            {num('Columns', 'cols', 2, 6)}
            {num('Rows', 'rows', 2, 6)}
          </>
        )}
        {kind === 'chimes' && num('Notes in the tune', 'length', 3, 9)}
        {kind === 'scales' && num('Items', 'count', 3, 8)}
        {kind === 'statues' && num('Statues', 'count', 2, 6)}
        {kind === 'inlay' && (
          <>
            {num('Columns', 'cols', 4, 7)}
            {num('Rows', 'rows', 4, 7)}
          </>
        )}
        {kind === 'ferry' && (
          <>
            {num('Passengers', 'count', 3, 6)}
            {num('Seats in the punt', 'seats', 1, 3)}
          </>
        )}
        {kind === 'weave' && (
          <>
            <label className="field field--inline">
              Picture
              <select
                value={weavePic}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  deal(v >= 0 ? { picture: v } : { cols: 6, rows: 6 });
                }}
              >
                {WEAVE_PICTURES.map((w, i) => (
                  <option key={w.name} value={i}>
                    {w.name}
                  </option>
                ))}
                <option value={-1}>Random knots</option>
              </select>
            </label>
            {weavePic < 0 && (
              <>
                {num('Columns', 'cols', 3, 10)}
                {num('Rows', 'rows', 3, 10)}
              </>
            )}
          </>
        )}
        {kind === 'stones' && (
          <>
            {num('Piles', 'piles', 1, 3)}
            {num('Most per turn (0 = any)', 'maxTake', 0, 9)}
            <label className="check">
              <input type="checkbox" checked={b.lastWins !== false} onChange={(e) => deal({ ...current, lastWins: e.target.checked })} /> Whoever takes the last stone wins
            </label>
          </>
        )}
        {kind === 'pour' && (
          <>
            <label className="field field--inline">
              Liquid
              <select value={(b.liquid as string) ?? 'wine'} onChange={(e) => deal({ ...current, liquid: e.target.value as BoardOptions['liquid'] })}>
                {['wine', 'water', 'acid', 'quicksilver'].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={!!b.spring} onChange={(e) => deal({ ...current, spring: e.target.checked })} /> A spring to fill from
            </label>
          </>
        )}
        {kind === 'mural' && (
          <>
            <label className="field field--inline">
              Size
              <select value={current.size ?? 3} onChange={(e) => deal({ ...current, size: Number(e.target.value) }, { picture: b.picture })}>
                <option value={3}>3 x 3 (8 panels)</option>
                <option value={4}>4 x 4 (15 panels)</option>
              </select>
            </label>
            <label className="field field--inline">
              Picture
              <select value={Number(b.picture ?? 0)} onChange={(e) => onChange({ ...puzzle, board: { ...b, picture: Number(e.target.value) } as unknown as Puzzle['board'] })}>
                {MURAL_PICTURES.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {(kind === 'channels' || kind === 'plates' || kind === 'mirrors') && (
          <>
            {num('Columns', 'cols', 3, kind === 'channels' ? 7 : 8)}
            {num('Rows', 'rows', 3, kind === 'channels' ? 7 : 8)}
          </>
        )}
        {kind === 'channels' && (
          <label className="field field--inline">
            Flow
            <select value={current.fluid ?? 'water'} onChange={(e) => deal({ ...current, fluid: e.target.value as BoardOptions['fluid'] })}>
              <option value="water">Water</option>
              <option value="lava">Lava</option>
              <option value="light">Light</option>
            </select>
          </label>
        )}
        {kind === 'bells' && (
          <label className="field field--inline">
            Layout
            <select value={current.layout ?? 'ring'} onChange={(e) => deal({ ...current, layout: e.target.value as BoardOptions['layout'] })}>
              <option value="ring">Ring of bells (7)</option>
              <option value="grid">Square of braziers (9)</option>
            </select>
          </label>
        )}
        {(kind === 'mural' || kind === 'bells') && (
          <label className="field field--inline">
            Move limit <span className="hint">(0 = none)</span>
            <input
              type="number"
              min={0}
              max={500}
              value={Number(b.moveLimit ?? 0)}
              onChange={(e) => onChange({ ...puzzle, board: { ...b, moveLimit: Math.max(0, Math.trunc(Number(e.target.value)) || 0) } as unknown as Puzzle['board'] })}
            />
          </label>
        )}
        {kind === 'channels' && (
          <label className="check">
            <input type="checkbox" checked={!!b.showFlow} onChange={(e) => onChange({ ...puzzle, board: { ...b, showFlow: e.target.checked } as unknown as Puzzle['board'] })} /> Show the flow
            before the sluice opens (easier)
          </label>
        )}
      </div>
      {kind === 'plates' && Array.isArray(b.safe) && (
        <p className="hint">
          Safe glyphs: {(b.safe as number[]).map((g) => PLATE_GLYPHS[g]).join(' and ')}. Put them in the clue as a verse or a mural for the players to puzzle out.
        </p>
      )}
      <button type="button" className="btn btn--small" onClick={() => deal(current, kind === 'mural' ? { picture: b.picture } : {})}>
        Deal a new {kind === 'mural' ? 'shuffle' : 'layout'}
      </button>
      <span className="hint"> Every layout dealt is checked to be solvable.</span>
    </div>
  );
}

/** How each numbered kind is written in the editor: shown as stored plus `offset`. */
const NUMBERED: Partial<Record<PuzzleKind, { label: string; offset: number; range: string; note?: string }>> = {
  runes: { label: 'Runes in order', offset: 1, range: '1 to 12' },
  rings: { label: 'Symbol on each ring', offset: 1, range: '1 to 8' },
  sigil: { label: 'Points in drawing order', offset: 1, range: '1 to 9', note: 'points run 1-3 across the top, 7-9 across the bottom' },
  dial: { label: 'Dial numbers in order', offset: 0, range: '0 to 39' },
  wards: { label: 'Notch depth at each place of the bit', offset: 0, range: '0 uncut to 3 deep' },
  levers: { label: 'Lift for each lever', offset: 0, range: '1 to 5' },
};

/** The answer of a numbered puzzle, as the GM writes it, with a rune preview where it helps. */
function NumberList({ puzzle, onChange }: { puzzle: Puzzle; onChange(seq: number[]): void }) {
  const seq = puzzle.sequence ?? [];
  const spec = NUMBERED[puzzle.kind] ?? { label: 'Answer', offset: 0, range: 'numbers' };
  const show = (ns: number[]) => ns.map((n) => n + spec.offset).join(', ');
  const [text, setText] = useState(show(seq));
  useEffect(() => setText(show(seq)), [seq.join(','), puzzle.kind]);
  return (
    <label className="field">
      {spec.label} <span className="hint">({spec.range}, separated by commas{spec.note ? `; ${spec.note}` : ''})</span>
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const nums = e.target.value
            .split(/[\s,]+/)
            .filter(Boolean)
            .map((x) => Number(x) - spec.offset);
          if (nums.every((n) => Number.isInteger(n))) onChange(nums);
        }}
      />
      {(puzzle.kind === 'runes' || puzzle.kind === 'rings') && (
        <span className="puzzle-edit__preview">
          {seq.map((n, i) => (
            <RuneGlyph key={i} i={n} size={18} />
          ))}
        </span>
      )}
    </label>
  );
}

function toTiles(r: { tiles: number[]; solution: number[] }): Partial<Puzzle> {
  return { tiles: r.tiles, sequence: r.solution };
}

/** Lines of text, one piece per line, kept as typed until they parse. */
function LinesField({ label, hint, lines, onChange }: { label: string; hint?: string; lines: string[]; onChange(lines: string[]): void }) {
  const [text, setText] = useState(lines.join('\n'));
  useEffect(() => {
    if (text.split('\n').map((l) => l.trim()).filter(Boolean).join('\n') !== lines.join('\n')) setText(lines.join('\n'));
  }, [lines.join('\n')]);
  return (
    <label className="field">
      {label} {hint && <span className="hint">({hint})</span>}
      <textarea
        rows={Math.max(3, Math.min(10, lines.length + 1))}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            e.target.value
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean),
          );
        }}
      />
    </label>
  );
}

/** Arrange: the pieces, the slots and what each slot takes. Written by hand, not dealt. */
function ArrangeEditor({ puzzle, onChange }: { puzzle: Puzzle; onChange(p: Puzzle): void }) {
  const b = (puzzle.board ?? randomBoard('arrange').board) as ArrangeSpec;
  const set = (patch: Partial<ArrangeSpec>) => onChange({ ...puzzle, board: { ...b, ...patch } as unknown as Puzzle['board'] });
  const sol = arrangeSolution(b);
  const setTokens = (tokens: string[]) => {
    const tk = tokens.slice(0, 12);
    set({ tokens: tk, slots: b.slots.map((sl) => ({ ...sl, accept: sl.accept.filter((t) => t < tk.length) })) });
  };
  const setSlots = (labels: string[]) => set({ slots: labels.slice(0, 10).map((label, i) => ({ label, accept: b.slots[i]?.accept ?? [] })) });
  const toggle = (slot: number, token: number) =>
    set({ slots: b.slots.map((sl, i) => (i !== slot ? sl : { ...sl, accept: sl.accept.includes(token) ? sl.accept.filter((t) => t !== token) : [...sl.accept, token].sort((x, y) => x - y) })) });
  return (
    <div className="field arrange-edit">
      <div className="btn-row">
        <LinesField label="Pieces" hint="one per line; decoys too" lines={b.tokens} onChange={setTokens} />
        <LinesField label="Slots" hint="one per line, in order" lines={b.slots.map((s) => s.label)} onChange={setSlots} />
      </div>
      <div className="arrange-edit__slots">
        <span className="hint">Tick the right piece (or pieces) for each slot. A slot with none ticked must be left empty.</span>
        {b.slots.map((sl, si) => (
          <div key={si} className="arrange-edit__slot">
            <strong>
              {sl.label} {sl.accept.length === 0 && <span className="hint">(stays empty)</span>}
            </strong>
            <span className="arrange-edit__choices">
              {b.tokens.map((t, ti) => (
                <label key={ti} className="check">
                  <input type="checkbox" checked={sl.accept.includes(ti)} onChange={() => toggle(si, ti)} /> {t}
                </label>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="btn-row">
        <label className="field field--inline">
          Judged
          <select value={b.check} onChange={(e) => set({ check: e.target.value as ArrangeSpec['check'] })}>
            <option value="each">as each piece is placed (wrong ones bounce back)</option>
            <option value="commit">when the party presents the whole arrangement</option>
          </select>
        </label>
        {b.check === 'commit' && (
          <>
            <label className="field field--inline">
              Right slots needed <span className="hint">(0 = all)</span>
              <input type="number" min={0} max={b.slots.length} value={b.need ?? 0} onChange={(e) => set({ need: Math.max(0, Math.min(b.slots.length, Math.trunc(Number(e.target.value)) || 0)) })} />
            </label>
            <label className="check">
              <input type="checkbox" checked={!!b.showCount} onChange={(e) => set({ showCount: e.target.checked })} /> Say how many were right
            </label>
          </>
        )}
        <label className="check">
          <input type="checkbox" checked={!!b.reuse} onChange={(e) => set({ reuse: e.target.checked })} /> A piece can go in more than one slot
        </label>
        <label className="field field--inline">
          A slot is called a
          <input value={b.slotNoun ?? ''} placeholder="slot" maxLength={20} onChange={(e) => set({ slotNoun: e.target.value || undefined })} />
        </label>
      </div>
      {sol && (
        <p className="hint">
          One right arrangement: {b.slots.map((sl, i) => `${sl.label}: ${sol[i] === null ? 'empty' : b.tokens[sol[i]!]}`).join('; ')}.
        </p>
      )}
    </div>
  );
}

/** Linked rings: ring names, notches, which rings each lever turns, and where the marks start. */
function LinkedEditor({ puzzle, onChange }: { puzzle: Puzzle; onChange(p: Puzzle): void }) {
  const b = (puzzle.board ?? randomBoard('linked').board) as LinkedSpec;
  const set = (patch: Partial<LinkedSpec>) => onChange({ ...puzzle, board: { ...b, ...patch } as unknown as Puzzle['board'] });
  const sol = linkedSolution(b, b.start);
  const setRings = (rings: string[]) => {
    const r = rings.slice(0, 5);
    set({ rings: r, start: r.map((_, i) => b.start[i] ?? 0), levers: b.levers.map((l) => ({ ...l, turns: l.turns.filter((t) => t < r.length) })) });
  };
  const setLevers = (names: string[]) => set({ levers: names.slice(0, 5).map((name, i) => ({ name, turns: b.levers[i]?.turns ?? [0] })) });
  const toggle = (lever: number, ring: number) =>
    set({ levers: b.levers.map((l, i) => (i !== lever ? l : { ...l, turns: l.turns.includes(ring) ? l.turns.filter((t) => t !== ring) : [...l.turns, ring].sort((x, y) => x - y) })) });
  return (
    <div className="field arrange-edit">
      <div className="btn-row">
        <LinesField label="Rings" hint="outermost first" lines={b.rings} onChange={setRings} />
        <LinesField label="Levers" lines={b.levers.map((l) => l.name)} onChange={setLevers} />
      </div>
      <div className="arrange-edit__scroll">
      <table className="arrange-edit__grid">
        <thead>
          <tr>
            <th>Rings each lever turns</th>
            {b.rings.map((r, i) => (
              <th key={i}>{r}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.levers.map((l, li) => (
            <tr key={li}>
              <th>{l.name}</th>
              {b.rings.map((_, ri) => (
                <td key={ri}>
                  <input type="checkbox" aria-label={`${l.name} turns ${b.rings[ri]}`} checked={l.turns.includes(ri)} onChange={() => toggle(li, ri)} />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th>Mark starts this many notches past the top</th>
            {b.rings.map((_, ri) => (
              <td key={ri}>
                <input
                  type="number"
                  min={0}
                  max={b.notches - 1}
                  value={b.start[ri] ?? 0}
                  onChange={(e) => set({ start: b.rings.map((__, k) => (k === ri ? Math.max(0, Math.min(b.notches - 1, Math.trunc(Number(e.target.value)) || 0)) : (b.start[k] ?? 0))) })}
                />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      </div>
      <div className="btn-row">
        <label className="field field--inline">
          Notches per ring
          <input type="number" min={2} max={12} value={b.notches} onChange={(e) => set({ notches: Math.max(2, Math.min(12, Math.trunc(Number(e.target.value)) || 6)), start: b.start.map((x) => x % Math.max(2, Math.min(12, Math.trunc(Number(e.target.value)) || 6))) })} />
        </label>
        <label className="field field--inline">
          Pull limit <span className="hint">(0 = none)</span>
          <input type="number" min={0} max={99} value={b.moveLimit ?? 0} onChange={(e) => set({ moveLimit: Math.max(0, Math.trunc(Number(e.target.value)) || 0) })} />
        </label>
        <button type="button" className="btn btn--small" onClick={() => onChange({ ...puzzle, ...randomBoard('linked', Math.random, { rings: b.rings.length, notches: b.notches }) })}>
          Deal random rings
        </button>
      </div>
      {sol && <p className="hint">Shortest answer: {sol.length} pulls ({b.levers.map((l, i) => [l.name, sol.filter((x) => x === i).length] as const).filter(([, n]) => n).map(([n, k]) => `${n} ×${k}`).join(', ')}).</p>}
    </div>
  );
}

/** Two hands: lever names, how close the pulls must be, and whether one person may pull both. */
function TwinEditor({ puzzle, onChange }: { puzzle: Puzzle; onChange(p: Puzzle): void }) {
  const b = (puzzle.board ?? randomBoard('twin').board) as TwinSpec;
  const set = (patch: Partial<TwinSpec>) => onChange({ ...puzzle, board: { ...b, ...patch } as unknown as Puzzle['board'] });
  return (
    <div className="field">
      <div className="btn-row">
        {[0, 1].map((i) => (
          <label key={i} className="field field--inline">
            Lever {i + 1}
            <input value={b.levers[i]} maxLength={40} onChange={(e) => set({ levers: (i === 0 ? [e.target.value, b.levers[1]] : [b.levers[0], e.target.value]) as [string, string] })} />
          </label>
        ))}
        <label className="field field--inline">
          Seconds between pulls
          <input type="number" min={0.5} max={5} step={0.5} value={b.window} onChange={(e) => set({ window: Math.max(0.5, Math.min(5, Number(e.target.value) || 2)) })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={!!b.sameHand} onChange={(e) => set({ sameHand: e.target.checked })} /> One player may pull both (one shared screen)
        </label>
      </div>
      <p className="hint">A pull left waiting longer than that counts as a wrong move when the next pull comes, so traps guarding this part fire then. Online, allow 2 seconds or more for lag.</p>
    </div>
  );
}
