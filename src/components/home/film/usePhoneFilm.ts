'use client';

import { useEffect, type RefObject } from 'react';
import type { LiveValue } from '@/lib/live-value';

/** How long each fabric close-up stays before the next one shows by itself. */
const CLOSE_UP_MS = 3500;
const COUNT_MS = 1100;

/**
 * The home film on phones: an ordinary page. Sections scroll with the finger (nothing is pinned or tied to the
 * scroll position); this hook only marks them as they come into view, and the motion itself is CSS (film.css):
 * `.anim` on the film = animations on, `.in` on a scene = it has been seen, `data-live` = it is on screen now.
 */
export function usePhoneFilm(root: RefObject<HTMLElement | null>, phone: boolean | null, closeUp: LiveValue<number>, closeUps: number) {
  useEffect(() => {
    const el = root.current;
    if (!phone || !el) return;
    const counters = [...el.querySelectorAll<HTMLElement>('.cnt')];
    const finish = (node: HTMLElement) => (node.textContent = node.dataset.to ?? '');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      counters.forEach(finish);
      return;
    }

    const frames = new Set<number>();
    const countUp = (node: HTMLElement) => {
      const to = Number(node.dataset.to);
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
        node.textContent = String(Math.round(to * (1 - (1 - p) ** 3)));
        if (p < 1) frames.add(requestAnimationFrame(step));
      };
      frames.add(requestAnimationFrame(step));
    };

    // the close-ups take turns while the fabric section is on screen, until the visitor picks one
    let timer = 0;
    let auto = closeUp.get();
    const next = () => {
      if (closeUp.get() !== auto) return window.clearInterval(timer);
      auto = (auto + 1) % closeUps;
      closeUp.set(auto);
    };

    const scenes = [...el.querySelectorAll<HTMLElement>('.scene')];
    const io = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const scene = target as HTMLElement;
          scene.dataset.live = isIntersecting ? '1' : '0';
          if (isIntersecting && !scene.classList.contains('in')) {
            scene.classList.add('in');
            scene.querySelectorAll<HTMLElement>('.cnt').forEach(countUp);
          }
          if (scene.classList.contains('s2')) {
            window.clearInterval(timer);
            if (isIntersecting && closeUp.get() === auto) timer = window.setInterval(next, CLOSE_UP_MS);
          }
        }
      },
      { rootMargin: '0px 0px -18% 0px' },
    );
    el.classList.add('anim');
    scenes.forEach((scene) => io.observe(scene));

    return () => {
      io.disconnect();
      window.clearInterval(timer);
      frames.forEach(cancelAnimationFrame);
      el.classList.remove('anim');
      scenes.forEach((scene) => {
        scene.classList.remove('in');
        delete scene.dataset.live;
      });
    };
  }, [root, phone, closeUp, closeUps]);
}
