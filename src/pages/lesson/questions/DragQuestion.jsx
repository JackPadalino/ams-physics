// Cards to put in boxes, by dragging, or by clicking a card and then its box.
import { createPortal } from 'react-dom';
import Html from '../../../components/Html.jsx';
import Note from '../../../components/Note.jsx';
import { useTileDrag } from '../../../hooks/useTileDrag.js';
import { checkTiles, placeTile } from '../../../lib/questions.js';

export default function DragQuestion({ q, a, onAnswer }) {
  const put = (tile, bin) => onAnswer((answer) => placeTile(q, answer, tile, bin));
  const { drag, startDrag, justDragged } = useTileDrag(put);
  const whereIs = (i) => a.place?.[i] ?? 'pile';
  const tilesIn = (bin) => q.tiles.map((_, i) => i).filter((i) => whereIs(i) === bin);

  function clickBin(bin) {
    if (!justDragged() && a.held !== undefined) put(a.held, bin);
  }
  function clickTile(e, i) {
    if (justDragged()) return;
    if (a.held !== undefined && a.held !== i && whereIs(i) !== 'pile') return;      // it's in a box, so the box gets the click
    e.stopPropagation();
    onAnswer((answer) => { if (answer.held === i) delete answer.held; else answer.held = i; });
  }
  const tiles = (bin) => tilesIn(bin).map((i) => {
    const settled = !!a.ok || !!a.locked?.includes(i);
    return (
      <button key={i} className={`tile ${settled ? 'right' : ''}${drag?.tile === i ? ' lifted' : ''}`} disabled={settled} aria-pressed={a.held === i}
        onClick={(e) => clickTile(e, i)} onPointerDown={(e) => startDrag(e, i)}><Html html={q.tiles[i].text} /></button>
    );
  });
  const over = (bin) => drag && drag.over === String(bin) ? ' over' : '', left = tilesIn('pile').length;

  return (
    <>
      {left > 0 && <div className={`pile${over('pile')}`} data-bin="pile" onClick={() => clickBin('pile')}>{tiles('pile')}</div>}
      <div className={q.one ? 'bins one' : 'bins'}>
        {q.bins.map((name, bin) => (
          <div key={bin} className={`bin${over(bin)}`} data-bin={bin} onClick={() => clickBin(bin)}>
            <button className="bin-name" disabled={a.ok}><Html html={name} /></button>
            {tiles(bin)}
          </div>
        ))}
      </div>
      {!a.ok && <button className="btn small" disabled={left > 0} onClick={() => onAnswer((answer) => checkTiles(q, answer))}>Check</button>}
      <div aria-live="polite"><Result q={q} a={a} /></div>
      {drag && createPortal(<div className="tile ghost" style={{ left: drag.x, top: drag.y, width: drag.width }}><Html html={q.tiles[drag.tile].text} /></div>, document.body)}
    </>
  );
}

function Result({ q, a }) {
  if (a.ok) return <Note kind="good"><Html html={q.done} /></Note>;
  if (!a.back) return null;
  return <Note kind="hint">{a.back === 1 ? 'One was in the wrong place, so it’s' : `${a.back} were in the wrong place, so they’re`} back in the pile. <Html html={q.hint} /></Note>;
}
