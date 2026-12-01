'use client';

import { useRef, useState } from 'react';
import { Icon, btnLight } from './ui';

/** Cloudinary's per-file limit; checked after shrinking, so big camera photos still go through. */
const MAX_MB = 10;
/** Longest side after shrinking. Plenty for full-width product photos and zoom. */
const MAX_SIDE = 2000;
/** Files already this small and within MAX_SIDE are sent as they are. */
const SKIP_BELOW_BYTES = 400 * 1024;
const WEBP_QUALITY = 0.86;
/** Uploads running at the same time. */
const PARALLEL = 4;

/**
 * Shrinks a photo in the browser to at most MAX_SIDE px (WebP) before upload, so a 6 MB phone photo
 * becomes a few hundred KB. Falls back to the original file if the browser can't decode or encode it.
 */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file;
  }
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= SKIP_BELOW_BYTES) return file;

    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, w, h);

    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY));
    // some browsers (older Safari) silently return PNG instead of WebP; keep whichever is smaller
    return out && out.size < file.size ? out : file;
  } finally {
    bitmap.close();
  }
}

/**
 * "Upload photos" button. Asks our server for one signature, shrinks each photo in the browser, then
 * sends them straight to Cloudinary (several at once) and hands back the https://res.cloudinary.com/… addresses
 * in the order the files were picked.
 */
export function ImageUpload({
  folder,
  multiple = false,
  disabled,
  onUploaded,
  label = 'Upload photo',
}: {
  folder: 'products' | 'blog' | 'categories';
  multiple?: boolean;
  disabled?: boolean;
  onUploaded: (urls: string[]) => void;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const busy = Boolean(status);

  async function upload(files: File[]) {
    setError('');
    const urls: (string | undefined)[] = new Array(files.length);
    const errors: string[] = [];
    try {
      const bad = files.find((f) => !f.type.startsWith('image/'));
      if (bad) throw new Error(`${bad.name} is not an image.`);

      setStatus('Preparing…');
      // one signature covers the whole batch: it signs folder/formats/timestamp, not the file (valid for an hour)
      const sig = await fetch('/admin/api/upload-signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder }),
      });
      const signed = (await sig.json().catch(() => ({}))) as { url?: string; fields?: Record<string, string>; error?: string };
      if (!sig.ok || !signed.url || !signed.fields) throw new Error(signed.error ?? 'Could not start the upload.');
      const { url, fields } = signed;

      let done = 0;
      const progress = () =>
        setStatus(files.length > 1 ? `Uploading… ${done} of ${files.length} done` : 'Uploading…');
      progress();

      async function one(i: number) {
        const file = files[i];
        const blob = await shrink(file);
        if (blob.size > MAX_MB * 1024 * 1024) throw new Error(`${file.name} is larger than ${MAX_MB} MB.`);
        const body = new FormData();
        for (const [k, v] of Object.entries(fields)) body.append(k, v);
        body.append('file', blob, file.name.replace(/\.\w+$/, '') + (blob.type === 'image/webp' ? '.webp' : ''));
        const res = await fetch(url, { method: 'POST', body });
        const out = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
        if (!res.ok || !out.secure_url) throw new Error(out.error?.message ?? `Upload of ${file.name} failed.`);
        urls[i] = out.secure_url;
      }

      // small worker pool: PARALLEL uploads at a time
      let next = 0;
      async function worker() {
        while (next < files.length) {
          const i = next++;
          try {
            await one(i);
          } catch (err) {
            errors.push(err instanceof Error ? err.message : `Upload of ${files[i].name} failed.`);
          }
          done++;
          progress();
        }
      }
      await Promise.all(Array.from({ length: Math.min(PARALLEL, files.length) }, worker));
      if (errors.length) throw new Error(errors.join(' '));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      const ok = urls.filter((u): u is string => Boolean(u));
      if (ok.length) onUploaded(ok);
      setStatus('');
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) void upload(files);
        }}
      />
      <button type="button" className={btnLight} disabled={disabled || busy} onClick={() => input.current?.click()}>
        <Icon name="image" className="h-4 w-4" /> {status || label}
      </button>
      {error && <p className="mt-2 text-xs font-semibold text-brand">{error}</p>}
    </div>
  );
}
