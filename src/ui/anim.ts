// Zerknödeln und Entknödeln (siehe CONTEXT.md: Papierkorb).

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function ghostOf(el: HTMLElement): HTMLElement {
  const r = el.getBoundingClientRect();
  const g = el.cloneNode(true) as HTMLElement;
  Object.assign(g.style, {
    position: 'fixed',
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    margin: '0',
    zIndex: '1000',
    pointerEvents: 'none',
    overflow: 'hidden',
  });
  g.classList.add('ghost');
  const wrinkles = document.createElement('div');
  wrinkles.className = 'wrinkles';
  g.appendChild(wrinkles);
  document.body.appendChild(g);
  return g;
}

/** Zerknüllt ein Element und lässt es zum Ziel (z. B. Papierkorb-Knopf) fliegen. */
export async function crumple(el: HTMLElement, target: HTMLElement | null): Promise<void> {
  const from = el.getBoundingClientRect();
  const to = target?.getBoundingClientRect();
  const g = ghostOf(el);
  el.style.visibility = 'hidden';
  const dx = to ? to.left + to.width / 2 - (from.left + from.width / 2) : 0;
  const dy = to ? to.top + to.height / 2 - (from.top + from.height / 2) : window.innerHeight;
  const dur = reduced() ? 300 : 1100;
  const wr = g.querySelector('.wrinkles') as HTMLElement;
  wr.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], { duration: dur, fill: 'forwards' });
  await g.animate(
    [
      { transform: 'none', borderRadius: '16px', filter: 'none' },
      { transform: 'scale(0.8, 0.7) rotate(-6deg) skew(4deg, -3deg)', borderRadius: '30%', offset: 0.18 },
      { transform: 'scale(0.55) rotate(14deg) skew(-6deg, 5deg)', borderRadius: '42%', filter: 'brightness(0.95) saturate(0.8)', offset: 0.36 },
      { transform: 'scale(0.36) rotate(-20deg)', borderRadius: '50%', filter: 'brightness(0.92) saturate(0.6)', offset: 0.52 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 120}px) scale(0.26) rotate(160deg)`, borderRadius: '50%', offset: 0.75 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.1) rotate(320deg)`, borderRadius: '50%', opacity: 0.4 },
    ],
    { duration: dur, easing: 'cubic-bezier(.4,.0,.4,1)', fill: 'forwards' },
  ).finished;
  g.remove();
}

/** Streicht ein zerknülltes Element in der Bildschirmmitte wieder glatt und lässt es nach oben davonschweben. */
export async function uncrumple(el: HTMLElement): Promise<void> {
  const r = el.getBoundingClientRect();
  const g = ghostOf(el);
  el.style.visibility = 'hidden';
  const dx = window.innerWidth / 2 - (r.left + r.width / 2);
  const dy = window.innerHeight / 2 - (r.top + r.height / 2);
  const big = Math.min(2.2, (Math.min(window.innerWidth, window.innerHeight) * 0.55) / r.width);
  const at = (k: number, extra = '') => `translate(${dx}px, ${dy}px) scale(${k}) ${extra}`;
  const dur = reduced() ? 300 : 1700;
  const wr = g.querySelector('.wrinkles') as HTMLElement;
  wr.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }], {
    duration: dur,
    fill: 'forwards',
  });
  await g.animate(
    [
      { transform: 'scale(0.85) rotate(-8deg)', borderRadius: '40%', filter: 'saturate(0.6)' },
      { transform: at(big * 0.5, 'rotate(14deg) skew(-6deg, 4deg)'), borderRadius: '40%', offset: 0.2 },
      { transform: at(big * 0.8, 'rotate(-5deg) skew(3deg, -2deg)'), borderRadius: '22%', offset: 0.38 },
      { transform: at(big * 1.05), borderRadius: '16px', filter: 'none', offset: 0.52 },
      { transform: at(big), borderRadius: '16px', offset: 0.75 },
      { transform: `translate(${dx}px, ${dy - window.innerHeight}px) scale(${big * 0.4})`, borderRadius: '16px', opacity: 0 },
    ],
    { duration: dur, easing: 'ease-in-out', fill: 'forwards' },
  ).finished;
  g.remove();
}

/** Kleiner Hüpfer als Rückmeldung (z. B. Kopie angelegt). */
export function pop(el: HTMLElement) {
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], {
    duration: 380,
    easing: 'ease-out',
  });
}

/** Konfetti-Regen bei „Fertig“. */
export function confetti(container: HTMLElement) {
  if (reduced()) return;
  const colors = ['#ff4d6d', '#ffd23f', '#4cc9f0', '#7bd389', '#9b5de5', '#ff9f1a'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('div');
    p.className = 'confetti';
    p.style.background = colors[i % colors.length];
    p.style.left = `${Math.random() * 100}%`;
    p.style.borderRadius = i % 3 === 0 ? '50%' : '3px';
    container.appendChild(p);
    const drift = (Math.random() - 0.5) * 200;
    p.animate(
      [
        { transform: `translate(0, -10vh) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${drift}px, 110vh) rotate(${720 * Math.random()}deg)`, opacity: 1 },
      ],
      { duration: 2200 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.3,.6,.6,1)' },
    ).finished.then(() => p.remove());
  }
}
