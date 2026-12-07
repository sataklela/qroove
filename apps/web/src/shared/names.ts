/**
 * Icons first, names on long press (Dancefloor × Astryx, from UnTXT's EDGE × Astryx): an icon-only
 * control has an aria-label for screen readers; a long press on a phone shows that name above it for
 * two seconds (Android's own tooltip convention). A pointer gets the same from `title` on hover.
 * Installed once from main.tsx; works for every icon button without each one opting in.
 */
const SELECTOR = 'button[aria-label], a[aria-label], summary[aria-label], [data-name]';

let tip: HTMLDivElement | null = null;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

function show(el: HTMLElement) {
  const name = el.dataset.name ?? el.getAttribute('aria-label');
  if (!name) return;
  // A control that already shows its own words needs no name popping up.
  if (!el.dataset.name && (el.textContent ?? '').trim().length > 2) return;
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'name-tip';
    tip.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tip);
  }
  tip.textContent = name;
  const r = el.getBoundingClientRect();
  tip.style.left = `${Math.round(r.left + r.width / 2)}px`;
  tip.style.top = `${Math.round(r.top)}px`;
  tip.classList.add('on');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => tip?.classList.remove('on'), 2000);
}

export function installLongPressNames() {
  // Chrome on Android fires contextmenu for a long press; preventing it stops the link menu.
  document.addEventListener('contextmenu', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>(SELECTOR);
    if (!el || !matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    show(el);
  });
  document.addEventListener('scroll', () => tip?.classList.remove('on'), {
    capture: true,
    passive: true,
  });
}
