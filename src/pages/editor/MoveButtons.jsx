// Up and down arrows. onMove(-1) moves it up and onMove(1) down.
import { useRef } from 'react';

export default function MoveButtons({ what, i, total, onMove }) {
  const up = useRef(null), down = useRef(null), busy = useRef(false);

  async function move(by) {
    if (busy.current) return;            // wait for the last move to save
    busy.current = true;
    try { await onMove(by); } finally { busy.current = false; }
    setTimeout(() => {                   // once it has moved, keep the keyboard on the same button
      const [pressed, other] = by < 0 ? [up.current, down.current] : [down.current, up.current];
      const button = pressed?.disabled ? other : pressed;
      button?.focus({ preventScroll: true });
      button?.scrollIntoView({ block: 'nearest' });
    });
  }
  return (
    <>
      <button ref={up} className="btn small" aria-label={`Move ${what} up`} disabled={i === 0} onClick={() => move(-1)}>↑</button>
      <button ref={down} className="btn small" aria-label={`Move ${what} down`} disabled={i === total - 1} onClick={() => move(1)}>↓</button>
    </>
  );
}
