// A pop-up over the page. Show it by rendering it, and take it away in onClose (Escape calls onClose too).
// Focus goes to the field marked data-autofocus, or the first one, and back to where it was afterwards.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function Modal({ title, wide = false, onClose, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    if (!dialog.current.open) dialog.current.showModal();
    dialog.current.querySelector('[data-autofocus]')?.focus();
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  // Browsers can insist on closing it when Escape is pressed twice. If the page still wants it, open it again.
  const closed = () => {
    onClose();
    setTimeout(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); });
  };

  return createPortal(
    <dialog ref={dialog} className={wide ? 'modal wide' : 'modal'} aria-labelledby="modal-title"
      onCancel={(e) => { e.preventDefault(); onClose(); }} onClose={closed}>
      <h2 id="modal-title">{title}</h2>
      {children}
    </dialog>,
    document.body,
  );
}
