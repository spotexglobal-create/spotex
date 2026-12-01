import type { CategoryLocale } from '@/lib/catalog/types';

/**
 * Machine translation with DeepL (server only), used by the admin so texts only have to be written in
 * English.  DEEPL_API_KEY  DeepL → Account → API Keys (a free-plan key ends in ":fx").
 * Without a key, or when DeepL fails, nothing is translated and the caller keeps what it has.
 */

/** Our locales → DeepL target languages (Norwegian = Bokmål). */
const TARGET: Record<Exclude<CategoryLocale, 'en'>, string> = { de: 'DE', no: 'NB', it: 'IT', fr: 'FR' };

export const translationConfigured = () => Boolean(process.env.DEEPL_API_KEY?.trim());

/**
 * Translates English texts into one language. Returns the translations in the same order, or null
 * when translation is not available (no key, DeepL error or timeout).
 */
export async function translateFromEnglish(texts: string[], to: Exclude<CategoryLocale, 'en'>): Promise<string[] | null> {
  const key = process.env.DEEPL_API_KEY?.trim();
  if (!key || !texts.length) return null;
  const host = key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
  try {
    const res = await fetch(`${host}/v2/translate`, {
      method: 'POST',
      headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: texts, source_lang: 'EN', target_lang: TARGET[to], preserve_formatting: true }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!res.ok) {
      console.error(`DeepL ${to}: HTTP ${res.status}`);
      return null;
    }
    const out = (await res.json()) as { translations?: { text: string }[] };
    const list = out.translations?.map((t) => t.text.trim());
    return list?.length === texts.length ? list : null;
  } catch (err) {
    console.error(`DeepL ${to}:`, err instanceof Error ? err.message : err);
    return null;
  }
}
