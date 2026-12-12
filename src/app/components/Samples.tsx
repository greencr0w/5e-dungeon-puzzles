import type { Encounter } from '../../engine';
import { findRuleset } from '../../rulesets';
import { go } from '../hooks';
import { saveEncounter } from '../storage';
import { TEMPLATES, buildTemplate } from '../templates';
import type { Template } from '../templates';

const GROUPS: { id: NonNullable<Template['group']>; title: string; blurb: string }[] = [
  { id: 'chamber', title: 'Fen chambers', blurb: 'Barrows, causeways and stilt-houses in a misty marsh, built with the dungeon chamber rules. New here? Start with the tutorial.' },
  { id: 'demo', title: 'Demos', blurb: 'Every chamber puzzle at least once, ready to run.' },
  { id: 'lock', title: 'Locks and chests', blurb: 'Doors and chests from the lockpicking rules, using the rules picked above. They work inside chambers too.' },
];

/**
 * The tutorials, sample chambers, demos and sample locks, under the library.
 * A tutorial goes straight to the run screen (and reopens the copy you already
 * have); the rest open in the editor as fresh copies you can change.
 */
export function Samples({ rulesetId, encounters }: { rulesetId: string; encounters: Encounter[] }) {
  return (
    <>
      {GROUPS.map((g) => (
        <section key={g.id} className={`templates templates--${g.id}`}>
          <h2>{g.title}</h2>
          <p className="hint">{g.blurb}</p>
          <ul className="list list--cards">
            {TEMPLATES.filter((t) => (t.group ?? 'chamber') === g.id).map((t) => {
              const rs = findRuleset(t.rulesetId ?? rulesetId) ?? findRuleset(rulesetId)!;
              return (
                <li key={t.id}>
                  <div className="templates__text">
                    <strong>{t.name}</strong>
                    {t.tutorial && <span className="chip chip--good">START HERE</span>}
                    <div className="hint">{t.description}</div>
                    <div className="templates__tags">
                      {t.shows.map((s) => (
                        <span key={s} className="feature-tag">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    className={`btn ${t.tutorial ? 'btn--primary' : ''}`}
                    onClick={() => {
                      const existing = t.tutorial ? encounters.find((e) => e.tutorial && e.name === t.name && e.ruleset.id === rs.id) : undefined;
                      if (existing) return go(`run/${existing.id}`);
                      const enc = buildTemplate(rs, t);
                      saveEncounter(enc);
                      go(`${t.tutorial ? 'run' : 'edit'}/${enc.id}`);
                    }}
                  >
                    {t.tutorial ? 'Start tutorial' : 'Use'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
