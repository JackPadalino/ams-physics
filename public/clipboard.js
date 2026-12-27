// Used by both the lessons (index.html) and the simulator (explore.html).
// No copying out of the app, and no pasting in. Text copied inside the app goes to a private clipboard kept
// here, so students can still move their own words around, but it never reaches the computer's clipboard.
// For teachers, the app sets data-paste="allowed" on <html>, which turns all of this off.
let held = '', toast, timer;
const off = () => document.documentElement.dataset.paste === 'allowed';

function say(message) {
  if (!toast) {
    toast = document.createElement('div');
    toast.setAttribute('role', 'status');
    toast.style.cssText = 'position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:99;max-width:90vw;padding:10px 18px;border:2px solid #17132b;border-radius:10px;background:#ffe7a8;color:#17132b;font:700 16px "Space Grotesk",system-ui,sans-serif;box-shadow:2px 2px 0 #17132b';
  }
  document.body.append(toast);
  toast.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => toast.remove(), 3000);
}
const isBox = (el) => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === 'text');
const free = (e) => off() || e.target.closest?.('.login');       // passwords can be pasted when signing in
const selected = (el) => isBox(el) ? el.value.slice(el.selectionStart, el.selectionEnd) : String(getSelection());

function take(e) {
  if (free(e)) return;
  e.preventDefault();
  const text = selected(e.target);
  if (!text) return;
  held = text;
  if (e.type === 'cut' && isBox(e.target) && !e.target.readOnly) document.execCommand('delete');
  say('Copied. You can only paste it inside this app.');
}
document.addEventListener('copy', take, true);
document.addEventListener('cut', take, true);
document.addEventListener('paste', (e) => {
  if (free(e)) return;
  e.preventDefault();
  if (held && isBox(e.target) && !e.target.readOnly) document.execCommand('insertText', false, held);
  else if (!held) say('Pasting from outside the app is turned off. Use your own words.');
}, true);
// dragging text in or out counts too
document.addEventListener('dragstart', (e) => e.preventDefault(), true);
for (const ev of ['dragover', 'drop']) document.addEventListener(ev, (e) => {
  if (free(e)) return;
  e.preventDefault();
  if (ev === 'dragover') e.dataTransfer.dropEffect = 'none';
}, true);
