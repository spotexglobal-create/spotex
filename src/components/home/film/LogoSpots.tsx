'use client';

import Image from 'next/image';
import { useState } from 'react';

export interface LogoSpot {
  key: string;
  name: string;
  /** Place on the gi, as fractions of its photo. */
  x: number;
  y: number;
}

const ZOOM = 2.7;
/** Shift (in % of the photo) that brings a spot to the middle without showing anything beyond the photo's edge. */
const shift = (at: number) => Math.min(0, Math.max(1 - ZOOM, 0.5 - at * ZOOM)) * 100;

/** Phones, "your brand": tapping a place in the list zooms the gi in on it; tapping it (or the gi) again zooms out. */
export function LogoSpots({ image, alt, spots }: { image: string; alt: string; spots: LogoSpot[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const spot = open === null ? null : spots[open];
  return (
    <div className="c-panel">
      <button type="button" className="c-view" onClick={() => setOpen(null)} tabIndex={spot ? 0 : -1} aria-label={alt}>
        <span className="c-gi" style={spot ? { transform: `translate(${shift(spot.x)}%, ${shift(spot.y)}%) scale(${ZOOM})` } : undefined}>
          <Image src={image} alt="" fill quality={90} sizes="(max-width: 800px) 180vw, 1px" />
        </span>
      </button>
      <ol>
        {spots.map((s, i) => (
          <li key={s.key}>
            <button type="button" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>
              <b>{String(i + 1).padStart(2, '0')}</b>
              {s.name}
              <svg viewBox="0 0 20 20" aria-hidden>
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d={i === open ? 'm12.8 12.8 4.2 4.2M6 8.5h5' : 'm12.8 12.8 4.2 4.2M6 8.5h5M8.5 6v5'} />
              </svg>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
