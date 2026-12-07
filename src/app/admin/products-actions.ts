'use server';

import { revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin/auth';
import { CATALOG_TAG, getCategoryRecords } from '@/lib/catalog';
import { HIGHLIGHTS, PRODUCT_TYPES, SPEC_LABELS, type Spec } from '@/lib/catalog/types';
import { connectDb, dbConfigured } from '@/lib/db/connect';
import { ProductModel } from '@/lib/db/models';
import en from '@/messages/en.json';

export interface ProductFormState {
  error?: string;
  /** Field names that failed validation. */
  fields?: string[];
}

const SPEC_VALUES = Object.keys(en.Catalog.values);
const UNITS = ['gsm', 'oz', 'cm'] as const;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Photos in public/ (/products/…) or Cloudinary uploads; the only hosts next/image is allowed to load (next.config.ts). */
const IMAGE = /^(\/[\w\-./]+|https:\/\/res\.cloudinary\.com\/[^\s"'<>]+)$/;

const str = (form: FormData, key: string, max = 120) => String(form.get(key) ?? '').trim().slice(0, max);
const oneOf = <T extends string>(list: readonly T[], v: string): v is T => (list as readonly string[]).includes(v);

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseSpecs(raw: string): Spec[] | null {
  const list = parseJson(raw);
  if (!Array.isArray(list) || list.length > 20) return null;
  const specs: Spec[] = [];
  for (const s of list as Record<string, unknown>[]) {
    const label = String(s?.label ?? '');
    if (!oneOf(SPEC_LABELS, label)) return null;
    if (s.value != null && s.value !== '') {
      const value = String(s.value);
      if (!SPEC_VALUES.includes(value)) return null;
      specs.push({ label, value: value as Spec['value'] });
    } else {
      const amount = Number(s.amount);
      const unit = String(s.unit ?? 'gsm');
      if (!Number.isFinite(amount) || amount <= 0 || amount > 100000 || !oneOf(UNITS, unit)) return null;
      specs.push({ label, amount, unit });
    }
  }
  return specs;
}

function parseImages(raw: string): string[] | null {
  const list = parseJson(raw);
  if (!Array.isArray(list) || list.length > 12) return null;
  const images = list.map((v) => String(v).trim()).filter(Boolean);
  return images.every((src) => src.length < 600 && IMAGE.test(src)) ? images : null;
}

/** Colour options: [{ name, hex, images }]. Null when something is wrong. Max 12 colours. */
function parseColours(raw: string): { name: string; hex: string; images: string[] }[] | null {
  const list = parseJson(raw);
  if (!Array.isArray(list) || list.length > 12) return null;
  const out: { name: string; hex: string; images: string[] }[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') return null;
    const c = item as Record<string, unknown>;
    const name = String(c.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const hex = String(c.hex ?? '').trim().toLowerCase();
    const images = parseImages(JSON.stringify(Array.isArray(c.images) ? c.images : []));
    if (!name || !/^#[0-9a-f]{6}$/.test(hex) || !images) return null;
    out.push({ name, hex, images });
  }
  return out;
}

function noDatabase(): ProductFormState {
  return { error: 'Saving is not available right now, so the changes were not saved.' };
}

/** Creates a product, or updates the one named by "originalSlug". */
export async function saveProduct(_: ProductFormState, form: FormData): Promise<ProductFormState> {
  await requireAdmin();
  if (!dbConfigured()) return noDatabase();

  const originalSlug = str(form, 'originalSlug');
  const code = str(form, 'code', 40).toUpperCase();
  // web address: made from the code for a new product; an existing product keeps its address so links keep working
  const slug = originalSlug || code.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const category = str(form, 'category');
  // product name: a name from the list becomes its type (translated everywhere); anything else is kept
  // as typed (type "general"); empty = the category name
  const typedName = str(form, 'name', 80).replace(/\s+/g, ' ');
  const known = PRODUCT_TYPES.find((t) => t !== 'general' && en.Catalog.types[t].toLowerCase() === typedName.toLowerCase());
  const type: string = known ?? 'general';
  const name = known || !typedName ? '' : typedName;
  const line = str(form, 'line', 60);
  const specs = parseSpecs(String(form.get('specs') ?? '[]'));
  const images = parseImages(String(form.get('images') ?? '[]'));
  // ticked description sentences; unknown keys are dropped, order follows HIGHLIGHTS
  const ticked = new Set(form.getAll('highlights').map(String));
  const highlights = HIGHLIGHTS.filter((h) => ticked.has(h));
  const colours = parseColours(String(form.get('colours') ?? '[]'));

  const fields: string[] = [];
  if (!colours) fields.push('colours');
  if (!code || !SLUG.test(slug)) fields.push('code');
  if (!(await getCategoryRecords()).some((c) => c.slug === category)) fields.push('category');
  if (!specs) fields.push('specs');
  if (!images) fields.push('images');
  else if (!images.length) fields.push('images');
  if (fields.length) return { error: 'Please check the highlighted fields.', fields };

  await connectDb();
  // a new product may not take an existing address; no two products share a code
  const clash =
    (!originalSlug && (await ProductModel.exists({ slug }))) || (await ProductModel.exists({ code, slug: { $ne: originalSlug || slug } }));
  if (clash) {
    return { error: `Product ${code} already exists. Use a new product code, or open ${code} from the product list to edit it.`, fields: ['code'] };
  }

  const data = {
    slug,
    code,
    category,
    type,
    ...(name ? { name } : {}),
    ...(line ? { line } : {}),
    ...(highlights.length ? { highlights } : {}),
    ...(colours!.length ? { colours: colours! } : {}),
    specs: specs!,
    images: images!,
    featured: form.get('featured') === 'on',
    visible: form.get('visible') === 'on',
  };

  if (originalSlug) {
    // fields left empty in the form are removed from the record
    const unset = { ...(name ? {} : { name: 1 }), ...(line ? {} : { line: 1 }), ...(highlights.length ? {} : { highlights: 1 }), ...(colours!.length ? {} : { colours: 1 }) };
    const res = await ProductModel.updateOne({ slug: originalSlug }, { $set: data, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
    if (!res.matchedCount) return { error: 'This product no longer exists. It may have been deleted.' };
  } else {
    const last = await ProductModel.findOne().sort({ order: -1 }).select('order').lean();
    await ProductModel.create({ ...data, order: (last?.order ?? 0) + 1 });
  }

  revalidateTag(CATALOG_TAG);
  redirect(`/admin/products/${slug}?saved=1`);
}

export async function deleteProduct(slug: string) {
  await requireAdmin();
  if (!dbConfigured()) return noDatabase();
  await connectDb();
  await ProductModel.deleteOne({ slug });
  revalidateTag(CATALOG_TAG);
  redirect('/admin/products?deleted=1');
}

/** Show or hide a product on the website from the products table. */
export async function setProductVisible(slug: string, visible: boolean): Promise<ProductFormState> {
  await requireAdmin();
  if (!dbConfigured()) return noDatabase();
  await connectDb();
  await ProductModel.updateOne({ slug }, { $set: { visible } });
  revalidateTag(CATALOG_TAG);
  return {};
}
