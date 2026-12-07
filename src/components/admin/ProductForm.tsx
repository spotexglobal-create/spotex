'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type FormEvent, useActionState, useState, useTransition } from 'react';
import { deleteProduct, saveProduct, type ProductFormState } from '@/app/admin/products-actions';
import { TYPES_BY_CATEGORY, type Product, type ProductColour, type Spec } from '@/lib/catalog/types';
import { ImageUpload } from './ImageUpload';
import { Card, CardTitle, Icon, btnDark, btnLight, field, fieldLabel } from './ui';

export interface Option {
  value: string;
  label: string;
}

export interface ProductFormOptions {
  categories: Option[];
  types: Option[];
  labels: Option[];
  /** Translatable spec values (message keys in "Catalog.values"). */
  values: Option[];
  /** Ready-made description sentences (message keys in "Catalog.highlights"). */
  highlights: Option[];
}

/** One editable spec row: either a fixed text value or a number with a unit. */
interface SpecRow {
  label: string;
  value: string;
  amount: string;
  unit: string;
}

const toRow = (s: Spec): SpecRow => ({ label: s.label, value: s.value ?? '', amount: s.amount != null ? String(s.amount) : '', unit: s.unit ?? 'gsm' });
const toSpec = (r: SpecRow) => (r.value ? { label: r.label, value: r.value } : { label: r.label, amount: Number(r.amount), unit: r.unit });

/** Same rule as the server: photos in public/ or Cloudinary (the hosts next/image may load). */
const IMAGE = /^(\/[\w\-./]+|https:\/\/res\.cloudinary\.com\/[^\s"'<>]+)$/;

const invalid = (state: ProductFormState, name: string) => state.fields?.includes(name);
const fieldCls = (state: ProductFormState, name: string, extra = '') => `${field} ${extra} ${invalid(state, name) ? '!border-brand' : ''}`;

/**
 * Product editor: details, specifications, photos and publishing. The same form adds a new product.
 * Saving needs the database; without it the form stays read-only.
 */
export function ProductForm({
  product,
  options,
  dbReady,
  saved,
  preview,
}: {
  product?: Product;
  options: ProductFormOptions;
  dbReady: boolean;
  saved?: boolean;
  preview?: { name: string; summary: string; description: string };
}) {
  const [state, action, saving] = useActionState(saveProduct, {});
  const [specs, setSpecs] = useState<SpecRow[]>(product?.specs.map(toRow) ?? [{ label: 'weight', value: '', amount: '', unit: 'gsm' }]);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [newImage, setNewImage] = useState('');
  const [colours, setColours] = useState<ProductColour[]>(product?.colours ?? []);
  const setColour = (i: number, patch: Partial<ProductColour>) => setColours((list) => list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const [deleting, startDelete] = useTransition();
  const disabled = !dbReady || saving;
  // name suggestions follow the category (its own translated names; categories added in the admin get all)
  const [category, setCategory] = useState(product?.category ?? options.categories[0]?.value ?? '');
  const own = TYPES_BY_CATEGORY[category];
  const suggestions = options.types.filter((o) => o.value !== 'general' && (!own || (own as readonly string[]).includes(o.value)));
  // what the name field shows: a typed name, else the translated name of its type ("general" = empty)
  const initialName = product?.name ?? (product && product.type !== 'general' ? (options.types.find((o) => o.value === product.type)?.label ?? '') : '');

  const setSpec = (i: number, patch: Partial<SpecRow>) => setSpecs((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const moveImage = (i: number, to: number) =>
    setImages((list) => {
      const next = [...list];
      const [item] = next.splice(i, 1);
      next.splice(to, 0, item);
      return next;
    });
  const [imageError, setImageError] = useState('');
  const addImage = () => {
    const src = newImage.trim();
    if (!IMAGE.test(src)) return setImageError('Use the Upload photos button, or paste the address of a photo already on this website.');
    if (!images.includes(src)) setImages([...images, src]);
    setNewImage('');
    setImageError('');
  };

  const onDelete = () => {
    if (!product || !confirm(`Delete ${product.code}? It disappears from the website. This cannot be undone.`)) return;
    startDelete(async () => {
      await deleteProduct(product.slug);
    });
  };

  // Submit through a transition instead of <form action>: React resets a form after an action runs,
  // which blanked every field when the server sent back an error.
  const [, startSave] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startSave(() => action(data));
  };

  return (
    <form onSubmit={onSubmit}>
      {!dbReady && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Icon name="database" className="mt-0.5 h-[18px] w-[18px]" />
          <p>
            <b>Read-only.</b> Saving is not available right now.
          </p>
        </div>
      )}
      {saved && !state.error && (
        <p className="mb-6 rounded-2xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Saved. The website shows the change within a few seconds.
        </p>
      )}
      {state.error && (
        <p role="alert" className="mb-6 rounded-2xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm font-semibold text-brand">
          {state.error}
        </p>
      )}

      <input type="hidden" name="originalSlug" value={product?.slug ?? ''} />
      <input type="hidden" name="specs" value={JSON.stringify(specs.map(toSpec))} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      {/* empty rows (no name) are left out, so an unused "Add colour" does not block saving */}
      <input type="hidden" name="colours" value={JSON.stringify(colours.filter((c) => c.name.trim()))} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardTitle title="Details" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <label>
                <span className={fieldLabel}>Product code</span>
                <input name="code" className={fieldCls(state, 'code')} defaultValue={product?.code} placeholder="SI-JJU-1010" required disabled={disabled} />
              </label>
              <label>
                <span className={fieldLabel}>Category</span>
                <select name="category" className={fieldCls(state, 'category')} value={category} onChange={(e) => setCategory(e.target.value)} disabled={disabled}>
                  {options.categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className={fieldLabel}>Product name</span>
                <input
                  name="name"
                  list="product-name-suggestions"
                  className={fieldCls(state, 'name')}
                  defaultValue={initialName}
                  placeholder={suggestions[0]?.label ? `e.g. ${suggestions[0].label}` : 'e.g. Hoodie'}
                  maxLength={80}
                  autoComplete="off"
                  disabled={disabled}
                />
                <datalist id="product-name-suggestions">
                  {suggestions.map((t) => (
                    <option key={t.value} value={t.label} />
                  ))}
                </datalist>
              </label>
              <label className="sm:col-span-2">
                <span className={fieldLabel}>Line name (optional)</span>
                <input name="line" className={field} defaultValue={product?.line} placeholder="e.g. Academy" disabled={disabled} />
                <span className="mt-1 block text-xs text-ink/65">Shown after the name, the same in every language: “Judo Uniform Academy”.</span>
              </label>
            </div>
          </Card>

          <Card>
            <CardTitle title="Specifications">
              <button
                type="button"
                className={btnLight}
                disabled={disabled || specs.length >= 20}
                onClick={() => setSpecs([...specs, { label: 'weave', value: options.values[0]?.value ?? '', amount: '', unit: 'gsm' }])}
              >
                <Icon name="plus" className="h-3.5 w-3.5" /> Add row
              </button>
            </CardTitle>
            <div className={`divide-y divide-ink/[0.07] ${invalid(state, 'specs') ? 'ring-1 ring-brand ring-inset' : ''}`}>
              {specs.map((s, i) => {
                const numeric = !s.value;
                return (
                  <div key={i} className="grid grid-cols-1 items-center gap-2 px-5 py-3 sm:grid-cols-[150px_1fr_auto] sm:gap-3">
                    <select className={`${field} mt-0`} value={s.label} onChange={(e) => setSpec(i, { label: e.target.value })} disabled={disabled} aria-label="Spec">
                      {options.labels.map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <select
                        className={`${field} mt-0`}
                        value={numeric ? '#' : s.value}
                        onChange={(e) => setSpec(i, { value: e.target.value === '#' ? '' : e.target.value })}
                        disabled={disabled}
                        aria-label="Value"
                      >
                        <option value="#">Number…</option>
                        {options.values.map((v) => (
                          <option key={v.value} value={v.value}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                      {numeric && (
                        <>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className={`${field} mt-0 w-24`}
                            value={s.amount}
                            onChange={(e) => setSpec(i, { amount: e.target.value })}
                            disabled={disabled}
                            aria-label="Amount"
                          />
                          <select className={`${field} mt-0 w-24`} value={s.unit} onChange={(e) => setSpec(i, { unit: e.target.value })} disabled={disabled} aria-label="Unit">
                            <option value="gsm">GSM</option>
                            <option value="oz">oz</option>
                            <option value="cm">cm</option>
                          </select>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSpecs(specs.filter((_, j) => j !== i))}
                      disabled={disabled}
                      className="justify-self-end rounded-lg px-2 py-1 text-xs font-bold text-ink/65 hover:bg-ink/5 hover:text-brand disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="border-t border-ink/[0.07] px-5 py-3 text-xs text-ink/65">Values are translated into every language automatically.</p>
          </Card>

          <Card>
            <CardTitle title="Description" />
            <div className="p-5">
              <p className="text-sm text-ink/75">
                The first sentence is written automatically from the product type and specifications, in every language. Tick the
                points that are true for this product; they are shown under it, translated as well.
              </p>
              {preview && (
                <p className="mt-3 rounded-xl bg-[#fafafa] px-4 py-3 text-sm text-ink">
                  <span className="mb-1 block text-[10px] font-bold tracking-[0.14em] text-ink/55 uppercase">Now on the website (English)</span>
                  {preview.description}
                </p>
              )}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {options.highlights.map((h) => (
                  <label key={h.value} className="flex items-start gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      name="highlights"
                      value={h.value}
                      defaultChecked={product?.highlights?.includes(h.value as never)}
                      className="mt-0.5 h-4 w-4 flex-none accent-[var(--color-brand)]"
                      disabled={disabled}
                    />
                    {h.label}
                  </label>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle title="Photos" />
            <div className={`p-5 ${invalid(state, 'images') ? 'ring-1 ring-brand ring-inset' : ''}`}>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {images.map((src, i) => (
                  <div key={src} className="group relative aspect-square overflow-hidden rounded-xl border border-ink bg-[#f3f3f3]">
                    <Image src={src} alt="" fill sizes="140px" className="object-cover mix-blend-multiply" />
                    {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">Main</span>}
                    {!disabled && (
                      <span className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                        <button type="button" title="Make main photo" onClick={() => moveImage(i, 0)} className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold shadow">
                          Main
                        </button>
                        <button
                          type="button"
                          title="Remove photo"
                          onClick={() => setImages(images.filter((x) => x !== src))}
                          className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-brand shadow"
                        >
                          ✕
                        </button>
                      </span>
                    )}
                  </div>
                ))}
                {!images.length && <p className="col-span-full text-sm text-ink/70">No photos yet. Add at least one.</p>}
              </div>
              <div className="mt-4">
                <ImageUpload
                  folder="products"
                  multiple
                  label="Upload photos"
                  disabled={disabled || images.length >= 12}
                  onUploaded={(urls) => setImages((list) => [...list, ...urls.filter((u) => !list.includes(u))].slice(0, 12))}
                />
                <p className="mt-1.5 text-xs text-ink/65">JPG, PNG or WebP, up to 10 MB each. White background works best.</p>
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  className={`${field} mt-0`}
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addImage();
                    }
                  }}
                  placeholder="Or paste a photo address"
                  disabled={disabled}
                  aria-label="Photo address"
                />
                <button type="button" className={btnLight} onClick={addImage} disabled={disabled || !newImage.trim()}>
                  Add
                </button>
              </div>
              {imageError && <p className="mt-2 text-xs font-semibold text-brand">{imageError}</p>}
            </div>
          </Card>

          <Card>
            <CardTitle title="Colours" />
            <div className={`space-y-3 p-5 ${invalid(state, 'colours') ? 'ring-1 ring-brand ring-inset' : ''}`}>
              <p className="text-sm text-ink/75">
                Visitors pick a colour on the product page and see its photos. Add the colour of the main photos first and leave its photos
                empty. Every colour needs a name.
              </p>
              {colours.map((c, i) => (
                <div key={i} className="rounded-xl border border-ink/15 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) => setColour(i, { hex: e.target.value })}
                      className="h-10 w-12 flex-none cursor-pointer rounded-lg border border-ink/20 bg-white p-1"
                      aria-label="Swatch colour"
                      disabled={disabled}
                    />
                    <input
                      className={`${field} mt-0 min-w-0 flex-1`}
                      value={c.name}
                      onChange={(e) => setColour(i, { name: e.target.value })}
                      placeholder="Colour name, e.g. Royal blue"
                      maxLength={40}
                      aria-label="Colour name"
                      disabled={disabled}
                    />
                    <button
                      type="button"
                      className={btnLight}
                      onClick={() => setColours((list) => list.filter((_, j) => j !== i))}
                      disabled={disabled}
                      title="Remove colour"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {c.images.map((src) => (
                      <span key={src} className="group relative h-16 w-16 overflow-hidden rounded-lg border border-ink/30 bg-[#f3f3f3]">
                        <Image src={src} alt="" fill sizes="64px" className="object-cover mix-blend-multiply" />
                        {!disabled && (
                          <button
                            type="button"
                            title="Remove photo"
                            onClick={() => setColour(i, { images: c.images.filter((x) => x !== src) })}
                            className="absolute top-1 right-1 rounded-md bg-white px-1 text-[10px] font-bold text-brand shadow"
                          >
                            ✕
                          </button>
                        )}
                      </span>
                    ))}
                    {!c.images.length && <span className="text-xs text-ink/65">No photos: uses the main photos above.</span>}
                  </div>
                  <div className="mt-2">
                    <ImageUpload
                      folder="products"
                      multiple
                      label="Upload photos of this colour"
                      disabled={disabled || c.images.length >= 12}
                      onUploaded={(urls) => setColour(i, { images: [...c.images, ...urls.filter((u) => !c.images.includes(u))].slice(0, 12) })}
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                className={btnLight}
                onClick={() => setColours((list) => [...list, { name: '', hex: '#1d3fb8', images: [] }])}
                disabled={disabled || colours.length >= 12}
              >
                + Add colour
              </button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardTitle title="Publishing" />
            <div className="space-y-4 p-5">
              <label className="flex items-center justify-between gap-3 text-sm font-semibold">
                Visible on website
                <input name="visible" type="checkbox" defaultChecked={product?.visible !== false} className="h-4 w-4 accent-[var(--color-brand)]" disabled={disabled} />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm font-semibold">
                Featured (category cover)
                <input name="featured" type="checkbox" defaultChecked={product?.featured} className="h-4 w-4 accent-[var(--color-brand)]" disabled={disabled} />
              </label>
              <button type="submit" className={`${btnDark} w-full justify-center`} disabled={disabled}>
                {saving ? 'Saving…' : product ? 'Save product' : 'Create product'}
              </button>
              {product && (
                <a
                  href={`/en/products/${product.category}/${product.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${btnLight} w-full justify-center`}
                >
                  <Icon name="eye" className="h-4 w-4" /> View on website
                </a>
              )}
              {product && dbReady && (
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={deleting || saving}
                  className="w-full rounded-full px-4 py-2 text-xs font-bold tracking-[0.08em] text-brand uppercase hover:bg-brand/5 disabled:opacity-40"
                >
                  {deleting ? 'Deleting…' : 'Delete product'}
                </button>
              )}
            </div>
          </Card>
          {product && preview && (
            <Card>
              <CardTitle title="Preview" />
              <div className="p-5">
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#f3f3f3]">
                  {product.images[0] && <Image src={product.images[0]} alt="" fill sizes="300px" className="object-contain p-3 mix-blend-multiply" />}
                </div>
                <p className="mt-3 text-[11px] font-extrabold tracking-[0.12em] text-brand">{product.code}</p>
                <p className="display text-2xl text-ink">{preview.name}</p>
                <p className="mt-1 text-xs text-ink/70">{preview.summary}</p>
              </div>
            </Card>
          )}
          <Link href="/admin/products" className="inline-block text-xs font-semibold text-ink/70 hover:text-brand">
            ← All products
          </Link>
        </div>
      </div>
    </form>
  );
}
