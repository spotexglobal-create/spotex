'use client';

import { useEffect, useRef, useState } from 'react';
import { createTurntable, type TurnModel } from './turntable';

/** Phones: the turning product over the hero photo. A sideways drag turns it, an up/down swipe scrolls the page. */
export function ProductTurn({ models, active }: { models: TurnModel[]; active: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const table = useRef<ReturnType<typeof createTurntable>>(null);
  const [ready, setReady] = useState(-1);

  useEffect(() => {
    const canvas = ref.current!;
    // the drag also starts on the link that lies over the product, so it is followed on their common box
    const box = canvas.parentElement!;
    const turn = createTurntable(canvas, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    table.current = turn;
    if (!turn) return; // no WebGL: the photo stays

    let from = 0;
    let x = 0;
    let time = 0;
    let down = false;
    let moved = false;
    const onDown = (e: PointerEvent) => {
      down = true;
      moved = false;
      from = x = e.clientX;
      time = e.timeStamp;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - from) < 6) return;
      if (!moved) {
        moved = true;
        x = e.clientX;
        turn.hold();
      }
      turn.drag((e.clientX - x) / box.clientWidth, (e.timeStamp - time) / 1000);
      x = e.clientX;
      time = e.timeStamp;
    };
    const onUp = () => {
      if (down && moved) turn.release();
      down = false;
    };
    // turning the product must not open its category
    const onClick = (e: MouseEvent) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    };
    const noDrag = (e: Event) => e.preventDefault();
    box.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    box.addEventListener('click', onClick, true);
    box.addEventListener('dragstart', noDrag);
    const io = new IntersectionObserver(([entry]) => turn.setVisible(entry.isIntersecting));
    io.observe(canvas);
    const onLost = () => setReady(-1);
    canvas.addEventListener('webglcontextlost', onLost);
    return () => {
      io.disconnect();
      box.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      box.removeEventListener('click', onClick, true);
      box.removeEventListener('dragstart', noDrag);
      canvas.removeEventListener('webglcontextlost', onLost);
      turn.destroy();
      table.current = null;
    };
  }, []);

  useEffect(() => {
    const turn = table.current;
    if (!turn) return;
    turn.show(models[active], () => {
      setReady(active);
      if (models[active + 1]) turn.preload(models[active + 1]);
    });
  }, [models, active]);

  return <canvas ref={ref} className="sl-turn3d" data-ready={ready === active || undefined} aria-hidden />;
}
