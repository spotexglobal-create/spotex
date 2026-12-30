/**
 * Phones: tells how far the page has scrolled through a part whose content stays on screen meanwhile (position:
 * sticky in CSS), from 0 to 1. Only the finger drives it: nothing plays by itself and nothing lags behind.
 * `sticky` is the element that stays in view inside `track`.
 */
export function watchProgress(track: HTMLElement, sticky: HTMLElement, onProgress: (progress: number) => void) {
  let frame = 0;
  let last = -1;
  const read = () => {
    frame = 0;
    const room = track.offsetHeight - sticky.offsetHeight;
    const stickAt = parseFloat(getComputedStyle(sticky).top) || 0;
    const progress = room > 0 ? Math.min(1, Math.max(0, (stickAt - track.getBoundingClientRect().top) / room)) : 0;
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
