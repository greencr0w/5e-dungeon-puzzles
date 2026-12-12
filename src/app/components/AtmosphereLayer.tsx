import { useEffect, useRef, useState } from 'react';
import { AMBIENT_GAP, ambientPick, durationOf, fxBus } from '../fx';
import type { AtmosphereLevel, FxKind, FxRequest, FxStrength } from '../fx';
import { play } from '../sound';
import { RUNES } from '../runes';

interface Active {
  key: number;
  kind: FxKind;
  strength: FxStrength;
  motes: { left: number; top: number; delay: number; size: number; drift: number; dur: number }[];
}

/**
 * Draws atmosphere effects over the whole app and, when level is not off, sets
 * off ambient moments now and then. Ambient moments pause while the tab is
 * hidden and while `ambient` is false (the editor). `ambientSound` is false in
 * the player window, so a second screen at the table doesn't double the sound.
 */
export function AtmosphereLayer({ level, ambient, sound, ambientSound }: { level: AtmosphereLevel; ambient: boolean; sound: boolean; ambientSound: boolean }) {
  const [active, setActive] = useState<Active | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const seq = useRef(0);

  // Show an effect when asked.
  useEffect(() => {
    if (level === 'off') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onFx = (e: Event) => {
      const { kind, strength, cue } = (e as CustomEvent<FxRequest>).detail;
      if (cue && soundRef.current) play(cue);
      const n = kind === 'dust' ? 10 + strength * 8 : kind === 'acid' ? 6 + strength * 3 : kind === 'wisp' ? strength : kind === 'fog' ? 3 + strength : kind === 'ripple' ? 3 : 0;
      const motes = Array.from({ length: n }, () => ({
        left: Math.random() * 100,
        top: 15 + Math.random() * 65,
        delay: Math.random() * 0.6,
        size: kind === 'ripple' ? 80 : kind === 'wisp' ? 7 + Math.random() * 5 : kind === 'fog' ? 380 + Math.random() * 320 : 1 + Math.random() * (kind === 'acid' ? 60 : 2.5),
        drift: (Math.random() - 0.5) * 40,
        dur: kind === 'wisp' ? 5 + Math.random() * 1.5 : kind === 'fog' ? 4.5 + Math.random() * 1.2 : 1.2 + Math.random() * 1.2,
      }));
      setActive({ key: ++seq.current, kind, strength, motes });
      clearTimeout(timer);
      timer = setTimeout(() => setActive(null), durationOf(kind, strength));
    };
    fxBus.addEventListener('fx', onFx);
    return () => {
      fxBus.removeEventListener('fx', onFx);
      clearTimeout(timer);
      setActive(null);
    };
  }, [level]);

  // Ambient moments.
  useEffect(() => {
    if (level === 'off' || !ambient) return;
    const [min, max] = AMBIENT_GAP[level];
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(
        () => {
          if (!document.hidden) {
            const { kind, strength, cue } = ambientPick(level);
            const withCue = ambientSound ? cue : undefined;
            if (kind) fxBus.dispatchEvent(new CustomEvent<FxRequest>('fx', { detail: { kind, strength, cue: withCue } }));
            else if (withCue && soundRef.current) play(withCue);
          }
          schedule();
        },
        (min + Math.random() * (max - min)) * 1000,
      );
    };
    schedule();
    return () => clearTimeout(timer);
  }, [level, ambient, ambientSound]);

  // A jolt shakes the page itself, so it goes on <body>.
  useEffect(() => {
    const cls = active && active.kind === 'jolt' ? ['fx-jolt', `fx-jolt--${active.strength}`] : [];
    if (cls.length) document.body.classList.add(...cls);
    return () => {
      if (cls.length) document.body.classList.remove(...cls);
    };
  }, [active]);

  if (!active) return null;
  return (
    <div key={active.key} className={`atmo atmo--${active.kind} atmo--s${active.strength}`} aria-hidden="true">
      {active.kind === 'arcane' && (
        <svg className="atmo__runes" viewBox="-100 -100 200 200">
          <circle r="80" />
          <circle r="66" />
          {RUNES.map((d, i) => (
            <path key={i} d={d} transform={`rotate(${i * 30}) translate(-3 -77)`} />
          ))}
        </svg>
      )}
      {active.motes.map((m, i) => (
        <span
          key={i}
          className="atmo__mote"
          style={{
            left: `${m.left}%`,
            ...(active.kind === 'wisp' || active.kind === 'fog' ? { top: `${m.top}%` } : {}),
            ...(active.kind === 'ripple' ? { left: '50%', top: '55%', animationDelay: `${i * 0.35}s` } : {}),
            width: `${m.size}px`,
            height: `${m.size}px`,
            animationDelay: `${m.delay}s`,
            animationDuration: `${m.dur}s`,
            ['--drift' as string]: `${m.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
