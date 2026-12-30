'use client';

import { useEffect, type RefObject } from 'react';
import { watchPass, watchProgress } from '@/lib/phone-scroll';

/**
 * The home film on phones: an ordinary page. Sections scroll with the finger; nothing snaps and nothing moves by
 * itself. Scrolling moves the collection and the factory's department names sideways. Besides that this hook only fills in
 * the numbers and lets each section fade in once (film.css: `.anim` on the film = fading is on, `.in` on a scene = it has been seen).
 */
export function usePhoneFilm(root: RefObject<HTMLElement | null>, phone: boolean | null) {
  useEffect(() => {
    const el = root.current;
    if (!phone || !el) return;
    el.querySelectorAll<HTMLElement>('.cnt').forEach((node) => (node.textContent = node.dataset.to ?? ''));
    const scenes = [...el.querySelectorAll<HTMLElement>('.scene')];
    const io = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.classList.add('in');
          io.unobserve(target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    el.classList.add('anim');
    scenes.forEach((scene) => io.observe(scene));

    // collection: the way scrolled moves the row on by the same share, from wherever a sideways swipe has left it
    const track = el.querySelector<HTMLElement>('.s5-track')!;
    const row = el.querySelector<HTMLElement>('.ring')!;
    let before = 0;
    let at = 0;
    const unwatch = watchProgress(track, track.querySelector<HTMLElement>('.s5')!, (progress) => {
      const length = row.scrollWidth - row.clientWidth;
      if (Math.abs(row.scrollLeft - at) > 2) at = row.scrollLeft;
      at = progress === 0 || progress === 1 ? progress * length : Math.min(length, Math.max(0, at + (progress - before) * length));
      before = progress;
      row.scrollLeft = at;
    });

    // factory: the department names pass by, the first row to the left and the second to the right
    const band = el.querySelector<HTMLElement>('.s7 .rushband')!;
    const rows = [...band.querySelectorAll<HTMLElement>('.rush')];
    const unwatchBand = watchPass(band, (progress) => {
      rows.forEach((names, i) => {
        // the last two names only repeat the first two: stop when the one before them is fully in view
        const repeat = names.children[names.children.length - 2] as HTMLElement;
        const way = Math.max(0, repeat.offsetLeft - band.clientWidth);
        names.style.transform = `translate3d(${-way * (i ? 1 - progress : progress)}px, 0, 0)`;
      });
    });

    return () => {
      unwatchBand();
      rows.forEach((names) => (names.style.transform = ''));
      unwatch();
      io.disconnect();
      el.classList.remove('anim');
      scenes.forEach((scene) => scene.classList.remove('in'));
    };
  }, [root, phone]);
}
