// Dragging a card with the mouse or a finger. The boxes are elements with data-bin (a number, or "pile").
//   drag         while dragging: { tile, x, y, width, over (the data-bin underneath) }. Otherwise null
//   startDrag    give it to the card's onPointerDown, with the card's number
//   justDragged  true for the click that ends a drag, which shouldn't count as a click
import { useRef, useState } from 'react';

export function useTileDrag(onDrop) {
  const [drag, setDrag] = useState(null);
  const ending = useRef(false);

  function startDrag(e, tile) {
    ending.current = false;
    if (e.button !== 0) return;
    const el = e.currentTarget, from = { x: e.clientX, y: e.clientY }, rect = el.getBoundingClientRect();
    const question = el.closest('.question'), scroller = el.closest('.panel-body');
    let moving = false, over = null;
    el.setPointerCapture(e.pointerId);

    const boxUnder = (x, y) => {
      const box = document.elementFromPoint(x, y)?.closest('[data-bin]');
      return box && question.contains(box) ? box.dataset.bin : null;
    };
    const move = ({ clientX: x, clientY: y }) => {
      if (!moving && Math.hypot(x - from.x, y - from.y) < 6) return;       // a shaky click isn't a drag
      moving = ending.current = true;
      over = boxUnder(x, y);
      setDrag({ tile, over, width: rect.width, x: rect.left + x - from.x, y: rect.top + y - from.y });
      const area = scroller.getBoundingClientRect();
      if (y > area.bottom - 40) scroller.scrollTop += 10; else if (y < area.top + 40) scroller.scrollTop -= 10;
    };
    const end = (ev) => {
      el.removeEventListener('pointermove', move);
      for (const name of ['pointerup', 'pointercancel']) el.removeEventListener(name, end);
      if (!moving) return;
      setTimeout(() => { ending.current = false; });
      setDrag(null);
      if (ev.type === 'pointerup' && over !== null) onDrop(tile, over === 'pile' ? 'pile' : +over);
    };
    el.addEventListener('pointermove', move);
    for (const name of ['pointerup', 'pointercancel']) el.addEventListener(name, end);
  }
  return { drag, startDrag, justDragged: () => ending.current };
}
