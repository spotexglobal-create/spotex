'use client';

import Image from 'next/image';
import { useState, type MouseEvent } from 'react';
import type { ProductColour } from '@/lib/catalog/types';

/**
 * Product photos: a square main view (hover to zoom into the fabric, the zoom follows the pointer)
 * with a column of thumbnails beside it on wide screens and below it on phones.
 * With colours, swatches under the photo switch to that colour's photos (a colour without photos
 * is the colour of the main photos).
 */
export function ProductGallery({
  images,
  alt,
  zoomHint,
  colours = [],
  colourLabel = 'Colour',
}: {
  images: string[];
  alt: string;
  zoomHint: string;
  colours?: ProductColour[];
  colourLabel?: string;
}) {
  // start on the colour of the main photos, if one is marked as such
  const [colour, setColour] = useState(() => colours.findIndex((c) => !c.images.length));
  const [active, setActive] = useState(0);
  const [origin, setOrigin] = useState<string | null>(null);

  const picked = colour >= 0 ? colours[colour] : undefined;
  const photos = picked?.images.length ? picked.images : images;
  const shown = photos[Math.min(active, photos.length - 1)];

  const follow = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const pick = (i: number) => {
    setColour(i);
    setActive(0);
  };

  return (
    <div>
      <div className="flex flex-col-reverse gap-3 md:flex-row">
        {photos.length > 1 && (
          <div className="flex gap-2.5 md:flex-col">
            {photos.map((src, i) => (
              <button
                key={src}
                type="button"
                aria-label={`${alt} ${i + 1}`}
                aria-current={i === active}
                onClick={() => setActive(i)}
                className={`relative h-16 w-14 flex-none overflow-hidden rounded-xl border-[1.5px] bg-soft transition-colors ${
                  i === active ? 'border-brand' : 'border-ink/20 hover:border-ink'
                }`}
              >
                <Image src={src} alt="" fill sizes="56px" className="photo-multiply object-cover" />
              </button>
            ))}
          </div>
        )}
        <div
          className="group relative mx-auto aspect-square w-full max-w-[460px] flex-1 cursor-zoom-in overflow-hidden rounded-[20px] border-[1.5px] border-ink/15 bg-soft lg:max-w-none"
          onMouseMove={follow}
          onMouseLeave={() => setOrigin(null)}
        >
          <Image
            key={shown}
            src={shown}
            alt={picked ? `${alt}, ${picked.name}` : alt}
            fill
            priority
            sizes="(min-width: 1024px) 40vw, 92vw"
            className="photo-multiply object-contain p-5 transition-transform duration-200 ease-out"
            style={{ transform: origin ? 'scale(1.9)' : 'none', transformOrigin: origin ?? '50% 50%' }}
          />
          <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-ink/80 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.12em] text-white uppercase transition-opacity group-hover:opacity-0">
            {zoomHint}
          </span>
        </div>
      </div>

      {/* colour swatches: picking one shows that colour's photos */}
      {colours.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] font-bold tracking-[0.16em] text-ink/70 uppercase">
            {colourLabel}: <span className="text-ink">{picked?.name ?? '—'}</span>
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label={colourLabel}>
            {colours.map((c, i) => (
              <button
                key={`${c.name}-${i}`}
                type="button"
                role="radio"
                aria-checked={i === colour}
                aria-label={c.name}
                title={c.name}
                onClick={() => pick(i)}
                className={`grid h-9 w-9 place-items-center rounded-full border-2 transition-transform hover:scale-110 ${
                  i === colour ? 'border-brand' : 'border-transparent'
                }`}
              >
                <span className="h-7 w-7 rounded-full ring-1 ring-ink/20" style={{ backgroundColor: c.hex }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
