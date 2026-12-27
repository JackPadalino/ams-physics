// Pop-ups for the teacher's pages.
import { esc } from './questions.js';

// Opens a pop-up over the page. Escape and [data-close] buttons close it. Returns the <dialog>.
export function popup(html, kind = '') {
  const d = document.createElement('dialog');
  d.className = `modal ${kind}`;
  d.setAttribute('aria-labelledby', 'modal-title');
  d.innerHTML = html;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) d.close(); });
  document.body.append(d);
  d.showModal();
  addEventListener('hashchange', () => d.close(), { once: true });       // going to another page closes it
  return d;
}
// Asks "are you sure?", then does it. Cancel is focused first, because it's the safe choice.
export function areYouSure(title, message, button, work) {
  const d = popup(`<h2 id="modal-title">${esc(title)}</h2><p>${esc(message)}</p><p class="note hint" role="alert" hidden></p>
    <div class="modal-actions"><button class="btn" data-close autofocus>Cancel</button><button class="btn danger-btn" data-go>${button}</button></div>`);
  const go = d.querySelector('[data-go]'), oops = d.querySelector('[role=alert]');
  go.onclick = async () => {
    go.disabled = true; oops.hidden = true;
    try { await work(); d.close(); }
    catch (err) { console.warn(err); oops.textContent = 'That didn’t work. Check your internet and try again.'; oops.hidden = false; go.disabled = false; }
  };
}
