/**
 * Phones: tells how far the page has scrolled through a part whose content stays on screen meanwhile (position:
 * sticky in CSS), from 0 to 1. Only the finger drives it: nothing plays by itself and nothing lags behind.
 * `sticky` is the element that stays in view inside `track`.
 */
export function watchProgress(track: HTMLElement, sticky: HTMLElement, onProgress: (progress: number) => void) {
  return watch(() => {
    const room = track.offsetHeight - sticky.offsetHeight;
    const stickAt = parseFloat(getComputedStyle(sticky).top) || 0;
    return room > 0 ? (stickAt - track.getBoundingClientRect().top) / room : 0;
  }, onProgress);
}

/** Phones: the way of an ordinary part up the screen, from 0 (comes out above the bottom bar) to 1 (goes under the header). */
export function watchPass(el: HTMLElement, onProgress: (progress: number) => void) {
  return watch(() => {
    const { top, height } = el.getBoundingClientRect();
    const from = window.innerHeight - BOTTOM_BAR - height;
    return (from - top) / (from - HEADER);
  }, onProgress);
}

const HEADER = 64;
const BOTTOM_BAR = 80;

function watch(measure: () => number, onProgress: (progress: number) => void) {
  let frame = 0;
  let last = -1;
  const read = () => {
    frame = 0;
    const progress = Math.min(1, Math.max(0, measure()));
    if (progress !== last) onProgress((last = progress));
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(read);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  read();
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    cancelAnimationFrame(frame);
  };
}
