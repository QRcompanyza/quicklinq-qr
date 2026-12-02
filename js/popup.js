// The Pay It Forward popup: shown on a visitor's first page open, then never again
// (the footer button still opens it on request).

// QR.co's iKhokha payment link. This one is Chroma's; swap in a QuickLinq link
// from the iKhokha dashboard when you have one.
export const PAY_LINK = 'https://pay.ikhokha.com/qrco/mpr/payitforward';

const KEY = 'quicklinq:pif-seen';

const LINES = [
  'This QR code cost you R0. Your last flat white cost R42. We’re not saying anything. We’re just saying.',
  'No ads. No account. No subscription. Just one small button you are almost definitely going to ignore.',
  'Your QR code is ready. Our hosting invoice is also ready. Coincidence? Yes. Mostly.',
  'Somewhere, another QR site just asked you to start a 7-day free trial. We didn’t. You’re welcome.',
  'Load-shedding can’t touch this QR code. It’s static. It will outlive us all.',
  'If this saved you five minutes, that’s five minutes. Pay it forward and we’ll call it even. Or don’t. We’ll be fine. Probably.',
  'We could have hidden the SVG button behind a paywall. We thought about it for one second and felt bad.',
];

let lastLine = -1;

export function show() {
  const dlg = document.getElementById('pif');
  let i;
  do i = Math.floor(Math.random() * LINES.length);
  while (i === lastLine && LINES.length > 1);
  lastLine = i;
  dlg.querySelector('[data-pif-line]').textContent = LINES[i];
  if (!dlg.open) dlg.showModal();
}

export function firstVisit() {
  try {
    if (localStorage.getItem(KEY)) return;
    localStorage.setItem(KEY, '1');
  } catch {
    // Storage blocked (private mode): skip rather than show it on every visit.
    return;
  }
  setTimeout(show, 600);
}

export function init() {
  const dlg = document.getElementById('pif');
  dlg.querySelector('[data-pif-pay]').href = PAY_LINK;
  dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
}
