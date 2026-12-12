import { useRef } from 'react';
import type { ViewCountdown } from '../../engine';

/**
 * Fen flourish: black water creeping up the bottom of the screen as the doom
 * clock runs down. Purely for show, under everything you click, and still when
 * Reduce motion is on (the waves stop; the level still rises).
 */
export function FenFlood({ clock, now }: { clock: ViewCountdown; now: number }) {
  const left = clock.unit === 'rounds' || clock.endsAt === null ? clock.remaining : Math.max(0, (clock.endsAt - now) / 1000);
  // The most time seen so far stands in for the whole clock (holding it back adds time).
  const most = useRef(left);
  if (left > most.current) most.current = left;
  const gone = most.current > 0 ? 1 - left / most.current : 1;
  const height = Math.round(Math.min(1, Math.max(0, gone)) * 22);
  return (
    <div className={`fen-flood ${gone >= 0.75 ? 'is-high' : ''}`} style={{ height: `${height}vh` }} aria-hidden="true">
      <div className="fen-flood__waves" />
    </div>
  );
}
