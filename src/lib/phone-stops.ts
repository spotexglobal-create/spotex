/**
 * Phones, home page: the pinned hero and film move in stops, one swipe per stop. The browser snaps the page to the
 * `.snap-stop` markers (globals.css); this tells the scene which stop the page is heading for, and the scene then
 * plays to it at its own steady pace. So nothing is tied to the speed of the finger and no scene rests half-way.
 */
export function watchStops(section: HTMLElement, stage: HTMLElement, count: number, onStop: (stop: number) => void) {
  /** -1 = not reached yet, `count` = scrolled past. */
  let current = -1;
  let frame = 0;
  const read = () => {
    frame = 0;
    const { top, bottom } = section.getBoundingClientRect();
    const height = stage.offsetHeight;
    let next = current;
    if (bottom < height * 0.7) next = count;
    else {
      // a stop is "chosen" once the page has moved a quarter of the way to it, in either direction
      const at = -top / ((section.offsetHeight - height) / (count - 1));
      const from = Math.max(-1, Math.min(count - 1, current));
      next = at > from + 0.25 ? Math.ceil(at - 0.25) : at < from - 0.25 ? Math.floor(at + 0.25) : from;
      next = Math.max(-1, Math.min(count - 1, next));
    }
    if (next !== current) onStop((current = next));
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(read);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  read();
  return () => {
    window.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(frame);
  };
}

/** Runs `relayout` when the width changes (rotating the phone); the address bar only changes the height. */
export function onWidthChange(relayout: () => void) {
  let width = window.innerWidth;
  const onResize = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    relayout();
  };
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
