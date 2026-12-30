'use client';

import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useState, type RefObject } from 'react';
import { onWidthChange, reducedMotion, watchStops } from '@/lib/phone-stops';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Chapter start times on the film timeline, in order. */
export const CHAPTERS = [
  ['fabric', 0],
  ['uniforms', 4.7],
  ['custom', 9.55],
  ['collection', 13.1],
  ['belts', 18.95],
  ['factory', 22.35],
  ['export', 25.15],
] as const;
export type ChapterKey = (typeof CHAPTERS)[number][0];

/** Extra timeline time given to the fabric close-ups; everything after the fabric scene moves by this much.
 *  Made for three close-ups: one more needs DETAILS_SLOT more here and in every later start time in this file. */
const DETAILS_EXTRA = 0.9;
/** Where the close-ups start and how long each one stays. */
const DETAILS_START = 1.5;
const DETAILS_SLOT = 0.75;
/** Extra time for the discipline line-up, and when / how long each discipline is highlighted. */
const LINEUP_EXTRA = 3.05;
const LINEUP_START = 5.95;
const LINEUP_SLOT = 0.6;
/** Extra time for the "your brand" scene (inserted at BRAND_SHIFT_AT), and when / how often a logo spot appears. */
const BRAND_EXTRA = 1.2;
const BRAND_SHIFT_AT = 11.3;
const BRAND_START = 10.25;
const BRAND_SLOT = 0.32;
/** Extra time for the product ring (inserted at RING_SHIFT_AT), and the stretch in which it turns. */
const RING_EXTRA = 2.2;
const RING_SHIFT_AT = 16.1;
const RING_START = 13.35;
const RING_END = 18.25;
/** Share of a line-up card's height taken by its photo (the rest is the label). */
const LINEUP_PHOTO = 0.72;

/**
 * Phones: the stops of the film, one swipe each. `at` is the film time where the scene stands complete; while the
 * visitor stays there the film drifts on to `until` and back (`seconds` per way): photos change, the ring turns.
 */
type PhoneStop = { at: number; until?: number; seconds?: number; steps?: number };
const phoneStops = (hasBelts: boolean): PhoneStop[] => [
  { at: 1.8, until: 3.45, seconds: 8 }, // fabric: its close-ups
  { at: 5.94, until: 8.9, seconds: 9 }, // uniforms: the disciplines light up in turn
  { at: 11.25 }, // your brand
  { at: 13 }, // collection: replaced below by the ring's own first and last product
  { at: hasBelts ? 20.35 : 18.7 }, // belts (without belt products: only the rank colours)
  { at: 22.5, until: 23.4, seconds: 9 }, // factory: the departments slide past
  { at: Infinity }, // export
];
export const PHONE_STOPS = 7;
/** Moves in equal steps with a rest between them. */
const restingEase = (steps: number) => (p: number) => {
  const step = Math.min(steps - 1, Math.floor(p * steps));
  const move = Math.max(0, (p * steps - step - 0.5) / 0.5);
  return (step + move * move * (3 - 2 * move)) / steps;
};

/** A CSS length variable in px, as it applies inside `el` (measured, so calc() works too). */
function cssPx(el: Element, name: string) {
  const probe = document.createElement('i');
  probe.style.cssText = `position:absolute;visibility:hidden;height:var(${name})`;
  el.append(probe);
  const height = probe.offsetHeight;
  probe.remove();
  return height;
}

function relRect(el: Element, stage: Element) {
  const r = el.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  return { left: r.left - s.left, top: r.top - s.top, width: r.width, height: r.height };
}

/** Animate a path being drawn, using its real length (pathLength-based dashes render as dots in Chrome). */
// The gap is longer than the path and the offset sits inside it, so not even a round cap shows before drawing starts.
const drawFrom = {
  strokeDasharray: (_: number, el: SVGPathElement) => `${el.getTotalLength()} ${el.getTotalLength() + 4}`,
  strokeDashoffset: (_: number, el: SVGPathElement) => el.getTotalLength() + 2,
};

/**
 * Builds the home film: one timeline, scrubbed by scrolling through `root`.
 * `onProgress` receives the scroll progress (0–1) and the active chapter.
 */
export function useFilmTimeline(
  root: RefObject<HTMLElement | null>,
  {
    ringCount,
    detailCount,
    hasBelts,
    phone,
    onDetail,
    onSpot,
    onProgress,
  }: {
    ringCount: number;
    detailCount: number;
    /** There are belt products to show in the belts scene. */
    hasBelts: boolean;
    /** Phone layout (null: not known yet), see usePhoneLayout. */
    phone: boolean | null;
    /** Called with the fabric close-up to show while scrolling through the fabric scene. */
    onDetail: (index: number) => void;
    /** Called with the discipline card in the spotlight in the uniforms scene (-1 when none is). */
    onSpot: (index: number) => void;
    onProgress: (progress: number, chapter: ChapterKey) => void;
  },
) {
  // Building the film (hundreds of tweens, each measuring the page) is the heaviest work on the home page.
  // It is done only once the film is about to come into view — while the visitor is still on the hero —
  // so opening the page stays fast.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '150% 0px 150% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [root]);

  // phones: the film is measured once and built anew when that no longer fits (rotated phone, late fonts)
  const [build, setBuild] = useState(0);
  useEffect(() => {
    if (!phone) return;
    let gone = false;
    const again = () => {
      if (!gone) setBuild((n) => n + 1);
    };
    // not on window "load": on a slow connection that comes while the visitor is already scrolling
    if (document.fonts.status !== 'loaded') void document.fonts.ready.then(again);
    const stop = onWidthChange(again);
    return () => {
      gone = true;
      stop();
    };
  }, [phone]);

  useGSAP(
    () => {
      if (!near || phone === null) return;
      const narrow = phone;
      const el = root.current!;
      const q = gsap.utils.selector(el);
      const one = <T extends Element = HTMLElement>(sel: string) => el.querySelector<T>(sel)!;
      const stage = one('.film-stage');
      const actor = one('.actor');

      /* ---- sizes that depend on the screen ---- */
      const sizeRing = () => {
        // layout height (not getBoundingClientRect): the wrap is scaled down while it animates in
        const boxH = one<HTMLElement>('.ringwrap').clientHeight;
        const cw = Math.max(120, Math.min(window.innerWidth * (narrow ? 0.7 : 0.2), 300, (boxH * 0.9) / 1.38));
        // radius big enough that neighbouring cards don't touch, whatever the number of products
        const fit = (cw * 1.4) / (2 * Math.sin(Math.PI / ringCount));
        // on phones the ring may run past the screen edges: the front card matters, the neighbours just peek in
        const r = Math.min(Math.max(cw * (narrow ? 1.5 : 1.9), fit), window.innerWidth * (narrow ? 2.2 : 0.5));
        one('.ring').style.setProperty('--cw', `${cw}px`);
        one('.ring').style.setProperty('--r', `${r}px`);
        one('.ringpos').style.setProperty('--r', `${r}px`);
      };
      sizeRing();

      // phones: the fabric inspector takes exactly the room left between the copy (heading, note, GSM
      // cards) and the bottom of the screen, so it never covers them on short phones and fills tall ones
      const sizeFabric = () => {
        const s2 = one<HTMLElement>('.s2');
        if (!narrow) return s2.style.removeProperty('--fab');
        const copy = one<HTMLElement>('.s2 .copy');
        const room = stage.offsetHeight - cssPx(stage, '--bot') - (copy.offsetTop + copy.offsetHeight) - 16;
        s2.style.setProperty('--fab', `${Math.round(Math.max(140, Math.min(room, window.innerWidth * 1.45)))}px`);
      };
      sizeFabric();

      // layout reads are cached until the next refresh: dozens of tween values ask for the same boxes,
      // and reading layout between GSAP's style writes forces a reflow each time
      const cache = new Map<string, unknown>();
      const once = <T,>(key: string, read: () => T) => {
        if (!cache.has(key)) cache.set(key, read());
        return cache.get(key) as T;
      };
      const px = (name: string) => once(`px:${name}`, () => cssPx(stage, name));

      /* ---- where the travelling dress goes (offsets from the stage centre) ---- */
      const actorH = () => actor.offsetHeight;
      const toCentre = (r: { left: number; top: number; width: number; height: number }) => ({
        x: r.left + r.width / 2 - window.innerWidth / 2,
        y: r.top + r.height / 2 - stage.offsetHeight / 2,
      });
      const slotWeave = () =>
        once('weave', () => {
          const r = relRect(one('.weave-slot'), stage);
          return { ...toCentre(r), s: (r.height * 0.96) / actorH() };
        });
      // layout box of the centre gi (offset* ignore GSAP transforms; the scene itself never moves)
      const giBox = () =>
        once('gi', () => {
          const s = relRect(one('.s3'), stage);
          const g = one('.gi-m');
          return { left: s.left + g.offsetLeft, top: s.top + g.offsetTop, w: g.offsetWidth, h: g.offsetHeight };
        });
      const slotUni = () => {
        const b = giBox();
        const h = b.h * LINEUP_PHOTO;
        return { x: b.left + b.w / 2 - window.innerWidth / 2, y: b.top + h / 2 - stage.offsetHeight / 2, s: h / actorH() };
      };
      // in the "your brand" scene the gi's photo (top 72% of its card) is moved down to the bottom of the
      // safe area and grown from its bottom edge until it reaches the header, so it fills the right side
      // phones: the gi stands in the left part of the panel that lists the logo spots (.c-places, whose
      // left padding keeps that part free), as big as the panel allows
      const phoneFit = () =>
        once('phoneFit', () => {
          const b = giBox();
          const gi = one('.gi-m');
          const photo = one('.gi-m .ph').offsetHeight;
          const copy = one('.s4 .copy');
          const panel = one('.s4 .c-places');
          const free = parseFloat(getComputedStyle(panel).paddingLeft);
          // the gi itself is about two thirds as wide as its photo
          const scale = Math.min((panel.offsetHeight - 12) / photo, free / (b.w * 0.68));
          // keeps the numbers on the gi the same size on every phone (film.css)
          gi.style.setProperty('--pk', String(1 / scale));
          const origin = b.h * LINEUP_PHOTO;
          const middle = copy.offsetTop + panel.offsetTop + panel.offsetHeight / 2;
          return {
            scale,
            x: copy.offsetLeft + panel.offsetLeft + free / 2 - (b.left + b.w / 2),
            // the gi sits a little above the middle of its photo
            y: middle - b.top - origin - (photo * 0.465 - origin) * scale,
          };
        });
      const camShift = () => {
        const b = giBox();
        if (narrow) return phoneFit().y;
        const bottom = stage.offsetHeight - px('--bot') - 6;
        return bottom - (b.top + b.h * LINEUP_PHOTO);
      };
      // desktop: grow to the header
      const camScale = () => {
        const b = giBox();
        return narrow ? phoneFit().scale : Math.min(2.2, (stage.offsetHeight - px('--bot') - px('--top') - 12) / (b.h * LINEUP_PHOTO));
      };
      const camX = () => {
        return narrow ? phoneFit().x : window.innerWidth * 0.2;
      };

      /* ---- initial state ---- */
      gsap.set(q('.s2, .s3, .s4, .s5, .s6, .s8, .beltwrap'), { autoAlpha: 0 });
      gsap.set(actor, { xPercent: -50, yPercent: -50 });
      gsap.set(q('.belt-head'), { yPercent: -50 });

      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
      const count = (sel: string, at: number) =>
        q(sel).forEach((node) => {
          const counter = { v: 0 };
          const to = Number(node.getAttribute('data-to'));
          tl.fromTo(counter, { v: 0 }, { v: to, duration: 0.8, ease: 'power1.out', onUpdate: () => (node.textContent = String(Math.round(counter.v))) }, at);
        });

      /* ---- fabric: the dress drops in, then a spec-sheet grid shows its real close-ups ---- */
      tl.set(q('.s2'), { autoAlpha: 1 }, 0)
        .fromTo(
          actor,
          { x: () => slotWeave().x, y: () => -stage.offsetHeight, rotate: -10, scale: () => slotWeave().s * 0.9, autoAlpha: 1 },
          { x: () => slotWeave().x, y: () => slotWeave().y, rotate: 0, scale: () => slotWeave().s, autoAlpha: 1, duration: 0.9, ease: 'power3.out' },
          0.1,
        )
        .from(q('.s2 .copy > *'), { x: -80, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, 0.35)
        // the detail grid appears where the dress stands (only opacity here: its position comes from CSS);
        // the tiles pop in and take turns in the spotlight after the timeline is extended (below)
        .fromTo(q('.dgrid'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 1.05)
        .to(actor, { autoAlpha: 0, duration: 0.15 }, 1.1)
        .from(q('.s2 .gsm > div'), { y: 60, rotate: -6, autoAlpha: 0, duration: 0.5, stagger: 0.12 }, narrow ? 0.7 : 1.4);
      count('.s2 .cnt', narrow ? 0.8 : 1.5); // phones: complete at the stop
      tl.to(q('.dgrid'), { autoAlpha: 0, duration: 0.3, ease: 'power3.in' }, 2.9)
        .to(actor, { autoAlpha: 1, duration: 0.15 }, 3.1)
        .to(q('.s2 .copy'), { x: -120, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 3.05)
        .set(q('.s2'), { autoAlpha: 0 }, 3.5)

        /* ---- uniforms: the dress walks into the discipline line-up and becomes the centre (BJJ) card ---- */
        .to(actor, { x: () => slotUni().x, y: () => slotUni().y, scale: () => slotUni().s, duration: 0.8 }, 3.05)
        .set(q('.gi-m'), { autoAlpha: 0 }, 3.55)
        .set(q('.s3'), { autoAlpha: 1 }, 3.6)
        .to(q('.gi-m'), { autoAlpha: 1, duration: 0.12 }, 3.86)
        .to(actor, { autoAlpha: 0, duration: 0.12 }, 3.9)
        // the other disciplines rise into place on both sides
        .from(q('.uni-side'), { y: () => stage.offsetHeight * 0.5, rotate: (i) => (i < 2 ? -10 : 10), autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 3.8)
        .from(q('.s3 .head > *'), { y: 60, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, 3.7)
        .from(q('.s3 .u-foot'), { y: 30, autoAlpha: 0, duration: 0.5 }, 4.3)

        /* ---- your brand: the other disciplines drop away, the camera pushes in on the gi; logo spots follow (below) ---- */
        .to(q('.uni-side'), { y: () => stage.offsetHeight * 0.45, autoAlpha: 0, duration: 0.7, stagger: 0.05, ease: 'power3.in' }, 5.2)
        .to(q('.gi-m .lab'), { autoAlpha: 0, duration: 0.3 }, 5.2)
        .to(q('.s3 .head'), { y: -80, autoAlpha: 0, duration: 0.6 }, 5.2)
        .to(q('.s3 .u-foot'), { y: 40, autoAlpha: 0, duration: 0.4 }, 5.2)
        .to(q('.gi-m'), { x: camX, y: camShift, scale: camScale, transformOrigin: `50% ${LINEUP_PHOTO * 100}%`, duration: 1 }, 5.4)
        // the grey card behind the gi dissolves, so the uniform stands on the clean white page
        .to(q('.gi-m .ph'), { backgroundColor: 'rgba(243, 243, 243, 0)', boxShadow: 'rgba(11, 11, 11, 0) 0px 0px 0px 0px inset', duration: 0.6 }, 5.5)
        // from here the gi is a showpiece, not a link: no card behind it, no click (both undo when scrolling back)
        .set(q('.gi-m'), { pointerEvents: 'none' }, 5.4)
        .set(q('.gi-m .ph'), { backgroundColor: 'transparent', boxShadow: 'none' }, 6.1)
        .set(q('.s4'), { autoAlpha: 1 }, 5.8)
        .from(q('.s4 .copy > *'), { x: () => (narrow ? 0 : -80), y: () => (narrow ? 16 : 0), autoAlpha: 0, duration: 0.6, stagger: 0.08 }, 5.9)

        /* ---- collection: the gi shrinks away, the product ring spins up ---- */
        .to(q('.s4 .copy'), { x: -120, autoAlpha: 0, duration: 0.5 }, 7.4)
        .to(q('.gi-m'), { scale: 0.2, autoAlpha: 0, duration: 0.55, ease: 'power3.in' }, 7.4)
        .set(q('.s3, .s4'), { autoAlpha: 0 }, 7.95)
        .set(q('.s5'), { autoAlpha: 1 }, 7.95)
        .from(q('.ringwrap'), { scale: 0.4, autoAlpha: 0, duration: 0.8, ease: 'expo.out' }, 7.95)
        .from(q('.s5 .head > *'), { y: -40, autoAlpha: 0, duration: 0.5, stagger: 0.08 }, 8.0)
        .from(q('.s5 .also'), { y: 30, autoAlpha: 0, duration: 0.5 }, narrow ? 8 : 8.4);

      tl.to(q('.s5'), { y: () => -stage.offsetHeight * 0.2, autoAlpha: 0, duration: 0.6, ease: 'power3.in' }, 11.1)

        /* ---- belts: rank bands sweep in, the black belt fills the screen ---- */
        .set(q('.s6'), { autoAlpha: 1 }, 11.3)
        .from(q('.stripe'), { scaleX: 0, duration: 0.6, stagger: 0.12, ease: 'power3.out' }, 11.3)
        .from(q('.stripe span'), { x: -60, autoAlpha: 0, duration: 0.4, stagger: 0.06 }, 11.6)
        .from(q('.belt-head'), { scale: 0.6, autoAlpha: 0, duration: 0.6 }, 11.8)
        .to(q('.belt-head'), { autoAlpha: 0, scale: 0.9, duration: 0.35 }, 12.8)
        .to(q('.stripe:not(.k)'), { flex: 0.0001, padding: 0, duration: 0.8, ease: 'power3.inOut' }, 12.9)
        .to(q('.stripe span'), { autoAlpha: 0, duration: 0.3 }, 12.9)
        .set(q('.beltwrap'), { autoAlpha: 1 }, 13.0)
        .from(q('.beltwrap .bhead'), { y: -30, autoAlpha: 0, duration: 0.45 }, 13.0)
        .from(q('.beltrow > a'), { y: () => stage.offsetHeight * 0.6, rotate: (i) => (i - 1.5) * 8, duration: 0.8, stagger: 0.08, ease: 'expo.out' }, 13.05)
        .to(q('.beltwrap'), { y: () => -stage.offsetHeight * 0.5, autoAlpha: 0, duration: 0.6, ease: 'power3.in' }, 14.3)

        /* ---- factory (black): departments rush past, numbers count up ---- */
        .to(q('.s7'), { clipPath: 'inset(0% 0 0 0)', duration: 0.5, ease: 'none' }, 14.6)
        .set(q('.s6'), { autoAlpha: 0 }, 15.1)
        .from(q('.s7 .head > *'), { y: 60, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, 14.9)
        .fromTo(q('.r1'), { x: '5%' }, { x: '-55%', duration: 2.4, ease: 'none' }, 14.9)
        .fromTo(q('.r2'), { x: '-55%' }, { x: '5%', duration: 2.4, ease: 'none' }, 14.9)
        .from(q('.s7 .stats > div'), { y: 80, autoAlpha: 0, duration: 0.5, stagger: 0.1 }, 15.4);
      count('.s7 .cnt', 15.5);

      /* ---- export: the black lifts away, routes draw out to each market ---- */
      // data-live starts the map's moving dots (film.css); scrubbing back above this point removes it again
      tl.set(q('.s8'), { autoAlpha: 1, attr: { 'data-live': '1' } }, 17.2)
        .to(q('.s7'), { clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'power3.inOut' }, 17.3)
        .from(q('.s8 .head > *'), { y: 60, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, 17.5)
        .from(q('.map'), { scale: 1.2, autoAlpha: 0, duration: 0.8 }, 17.5)
        .from(q('.city.origin'), { scale: 0, duration: 0.4, ease: 'back.out(3)' }, 18.0);
      // the header is see-through on desktop: tell it when black is behind it, so the logo turns white (globals.css)
      const page = document.documentElement;
      // (read from the film's position on every update, so it is right in both scroll directions)
      tl.addLabel('headerDark', 13.46).addLabel('headerLight', 17.74);
      const markHeader = () => {
        const at = tl.time();
        const value = at >= tl.labels.headerDark && at < tl.labels.headerLight ? 'dark' : 'light';
        if (page.dataset.header !== value) page.dataset.header = value;
      };
      tl.eventCallback('onUpdate', markHeader);
      if (narrow) {
        // phones show the route board instead of the map (its cards come in by CSS), so the film ends
        // right after the heading instead of keeping the visitor scrolling while the hidden map draws
        tl.to({}, { duration: 0.3 }, 18.1);
      } else {
        const arcs = q('.arc');
        const arcGap = 1.8 / arcs.length;
        arcs.forEach((arc, i) => {
          tl.fromTo(arc, drawFrom, { strokeDashoffset: 0, duration: 0.5, ease: 'power1.inOut' }, 18.2 + i * arcGap).from(
            q(`.city[data-i="${i}"]`),
            { scale: 0, autoAlpha: 0, duration: 0.3, ease: 'back.out(3)' },
            18.5 + i * arcGap,
          );
          // the market's country fills in as its route lands
          tl.from(q(`.mk[data-i="${i}"]`), { autoAlpha: 0, duration: 0.3 }, 18.5 + i * arcGap);
          tl.from(q(`.flow[data-i="${i}"]`), { autoAlpha: 0, duration: 0.3 }, 18.5 + i * arcGap);
        });
        tl.from(q('.markets span'), { y: 30, autoAlpha: 0, duration: 0.4, stagger: 0.1 }, 19.6).to({}, { duration: 0.6 }, 20.4);
      }

      /* ---- fabric close-ups: make room after the fabric scene, then a spec-sheet grid of real details ---- */
      tl.shiftChildren(DETAILS_EXTRA, true, 2.85);
      // the inspector pops in, then steps through the close-ups at an even pace while the visitor scrolls
      tl.fromTo(q('.fi'), { y: 40, scale: 0.94, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.4, ease: 'back.out(1.6)' }, 1.05);
      const step = { i: 0 };
      let shown = 0;
      tl.fromTo(
        step,
        { i: 0 },
        {
          i: detailCount - 1,
          duration: (detailCount - 1) * DETAILS_SLOT,
          ease: 'none',
          onUpdate: () => {
            const next = Math.round(step.i);
            if (next !== shown) onDetail((shown = next));
          },
        },
        DETAILS_START + DETAILS_SLOT / 2,
      );

      /* ---- discipline line-up: make room, then light up each discipline from left to right ---- */
      tl.shiftChildren(LINEUP_EXTRA, true, 6.05);
      const cards = q('.lineup .uni-in');
      cards.forEach((_, k) => {
        tl.to(cards, {
          opacity: (i) => (i === k ? 1 : 0.38),
          scale: (i) => (i === k ? 1.05 : 0.95),
          duration: 0.2,
          ease: 'power2.out',
        }, LINEUP_START + k * LINEUP_SLOT);
      });
      const spotStep = { i: 0 };
      let spotShown = -1;
      tl.fromTo(
        spotStep,
        { i: 0 },
        {
          i: cards.length,
          duration: cards.length * LINEUP_SLOT,
          ease: 'none',
          onUpdate: () => {
            const next = spotStep.i > 0 && spotStep.i < cards.length ? Math.floor(spotStep.i) : -1;
            if (next !== spotShown) onSpot((spotShown = next));
          },
        },
        LINEUP_START,
      );
      // all back to normal before the centre card moves on to the custom scene
      tl.to(cards, { opacity: 1, scale: 1, duration: 0.2 }, LINEUP_START + cards.length * LINEUP_SLOT);

      /* ---- your brand: make room, then show where a logo can go, one spot at a time ---- */
      // phones: all six spots at once and no extra hold, so one swipe moves on (desktop: two steps of three)
      const brandExtra = narrow ? 0 : BRAND_EXTRA;
      // everything after the brand scene comes this much earlier on phones
      const brandSaved = BRAND_EXTRA - brandExtra;
      if (brandExtra) tl.shiftChildren(brandExtra, true, BRAND_SHIFT_AT);
      q('.place').forEach((place, k) => {
        const group = narrow || k < 3 ? 0 : 1;
        tl.fromTo(
          place,
          { autoAlpha: 0, scale: 0.4 },
          { autoAlpha: 1, scale: 1, duration: 0.25, ease: 'back.out(2.2)' },
          BRAND_START + group * BRAND_SLOT * 1.4 + (k % 3) * 0.05,
        );
      });

      /* ---- collection: make room, then the ring turns smoothly through every product ---- */
      tl.shiftChildren(RING_EXTRA, true, RING_SHIFT_AT - brandSaved);
      const ringStart = RING_START - brandSaved;
      const seg = 360 / ringCount;
      const slot = (RING_END - RING_START) / ringCount;
      gsap.set(q('.ring'), { rotateX: -2 });
      tl.to(q('.ring'), { rotateY: -(ringCount - 1) * seg, duration: (ringCount - 1) * slot, ease: 'none' }, ringStart + slot * 0.5)
        .addLabel('ringFirst', ringStart + slot * 0.5)
        .addLabel('ringLast', ringStart + slot * (ringCount - 0.5));
      // chapter start times (for the scene counter) after the brand scene move with it
      const chapterAt = (at: number) => (at > BRAND_SHIFT_AT ? at - brandSaved : at);

      if (narrow) tl.pause();
      else ScrollTrigger.create({
        trigger: el,
        // start while the film is still scrolling in, so there is never a blank white screen after the hero
        start: 'top 75%',
        end: 'bottom bottom',
        scrub: 1,
        animation: tl,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const t = self.progress * tl.duration();
          let chapter: ChapterKey = 'fabric';
          for (const [key, at] of CHAPTERS) if (t >= chapterAt(at) - 0.3) chapter = key;
          onProgress(self.progress, chapter);
        },
      });

      // re-measure before every refresh; afterwards sweep end → start → current so
      // every "from" state is re-applied and nothing shows up before its scene
      const onRefreshInit = () => {
        cache.clear();
        sizeRing();
        sizeFabric();
      };
      const onRefresh = () => {
        const p = tl.progress();
        tl.progress(1, true).progress(0, true).progress(p, true);
        markHeader();
      };
      if (!narrow) {
        ScrollTrigger.addEventListener('refreshInit', onRefreshInit);
        ScrollTrigger.addEventListener('refresh', onRefresh);
      }
      onRefresh();

      // phones: play to the stop the visitor swiped to, then let that scene live until the next swipe
      let move: gsap.core.Tween | undefined;
      let drift: gsap.core.Tween | undefined;
      const undo: (() => void)[] = [];
      if (narrow) {
        const calm = reducedMotion();
        const stops: PhoneStop[] = phoneStops(hasBelts).map((stop) => ({ ...stop, at: Math.min(stop.at, tl.duration()) }));
        // the ring goes product by product and rests on each, so there is always one card in front
        stops[3] = { at: tl.labels.ringFirst, until: tl.labels.ringLast, seconds: ringCount * 2.4, steps: ringCount - 1 };
        let ready = false; // the first stop is where the visitor already is: no travelling there
        const goTo = (i: number) => {
          el.toggleAttribute('data-on', i >= 0); // slides the film over the hero (film.css)
          move?.kill();
          drift?.kill();
          drift = undefined;
          if (i >= stops.length) return;
          const { at, until, seconds, steps }: PhoneStop = i < 0 ? { at: 0 } : stops[i];
          const live = () => {
            if (until && !calm) drift = gsap.to(tl, { time: until, duration: seconds, delay: 1.2, ease: steps ? restingEase(steps) : 'none', yoyo: true, repeat: -1, repeatDelay: 1.2 });
          };
          if (calm || !ready) {
            tl.time(at);
            live();
          } else move = gsap.to(tl, { time: at, duration: Math.min(1.5, 0.7 + Math.abs(at - tl.time()) * 0.14), ease: 'sine.inOut', onComplete: live });
        };
        undo.push(watchStops(el, stage, stops.length, goTo));
        ready = true;
        // the last stop reaches to the end of the page: below the film the page scrolls freely, without snapping
        const last = q('.snap-stop').at(-1) as HTMLElement;
        const fit = () => {
          last.style.height = '';
          last.style.height = `${document.documentElement.scrollHeight - last.getBoundingClientRect().top - window.scrollY}px`;
        };
        fit();
        const resized = new ResizeObserver(fit);
        resized.observe(document.body);
        undo.push(() => resized.disconnect());
        // touching the photos or the ring stops the drift, so a tap hits what the visitor sees
        const hold = (e: Event) => {
          if ((e.target as Element).closest('.fi, .ring')) drift?.pause();
        };
        el.addEventListener('pointerdown', hold);
        undo.push(() => el.removeEventListener('pointerdown', hold));
      }

      return () => {
        undo.forEach((fn) => fn());
        move?.kill();
        drift?.kill();
        ScrollTrigger.removeEventListener('refreshInit', onRefreshInit);
        ScrollTrigger.removeEventListener('refresh', onRefresh);
        page.removeAttribute('data-header');
      };
    },
    { scope: root, dependencies: [near, phone, build, ringCount, detailCount, hasBelts, onDetail, onSpot], revertOnUpdate: true },
  );
}
