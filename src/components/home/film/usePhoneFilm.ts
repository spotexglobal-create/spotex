'use client';

import { useEffect, type RefObject } from 'react';

/**
 * The home film on phones: an ordinary page. Sections scroll with the finger; nothing is pinned, nothing snaps and
 * nothing moves by itself. This hook only fills in the numbers and lets each section fade in once (film.css:
 * `.anim` on the film = fading is on, `.in` on a scene = it has been seen).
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
    return () => {
      io.disconnect();
      el.classList.remove('anim');
      scenes.forEach((scene) => scene.classList.remove('in'));
    };
  }, [root, phone]);
}
