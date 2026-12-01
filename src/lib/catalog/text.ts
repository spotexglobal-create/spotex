import { getLocale, getTranslations } from "next-intl/server";
import { getCategoryRecords } from "./index";
import type { CategoryLocale, CategorySlug, Product, Spec } from "./types";

/**
 * Turns language-independent catalogue records into display text for the current locale.
 * Category names and intros come from the database (admin → Categories) and fall back to the
 * message files when a language is left empty. Server-only (uses getTranslations).
 */
export async function getCatalogText() {
  const [t, locale, records] = await Promise.all([
    getTranslations("Catalog"),
    getLocale(),
    getCategoryRecords(),
  ]);
  const record = new Map(records.map((r) => [r.slug, r]));
  const stored = (slug: CategorySlug, field: "name" | "intro") =>
    record.get(slug)?.[field][locale as CategoryLocale];

  const specValue = (spec: Spec) =>
    spec.value
      ? t(`values.${spec.value}`)
      : t(`units.${spec.unit ?? "gsm"}`, { n: spec.amount ?? 0 });

  // this language's text from the admin, else the built-in translation, else the English text from the
  // admin (categories added in the admin have no built-in translation), else the address itself
  const categoryText = (slug: CategorySlug, field: "name" | "intro") => {
    const key = `categories.${slug}.${field}` as Parameters<typeof t>[0];
    return stored(slug, field) || (t.has(key) ? t(key) : "") || record.get(slug)?.[field].en || (field === "name" ? slug : "");
  };
  const categoryName = (slug: CategorySlug) => categoryText(slug, "name");

  return {
    categoryName,
    categoryIntro: (slug: CategorySlug) => categoryText(slug, "intro"),
    productName: (p: Product) => {
      // a typed name as written; else the translated type; "general" products are named after their category
      const base = p.name || (p.type === "general" ? categoryName(p.category) : t(`types.${p.type}`));
      return p.line ? `${base} ${p.line}` : base;
    },
    specLabel: (spec: Spec) => t(`labels.${spec.label}`),
    specValue,
    /** Short one-line summary, e.g. "Pearl weave · 280 GSM · Ripstop". */
    summary: (p: Product) => p.specs.slice(0, 3).map(specValue).join(" · "),
    /**
     * Product description, built from its name and specs in the current language (no translation
     * service needed), e.g. "Jiu-Jitsu Gi: Pearl weave · Poly-cotton · 280 GSM. Made to order …".
     */
    description: (p: Product) => {
      const base = p.name || (p.type === "general" ? categoryName(p.category) : t(`types.${p.type}`));
      const name = p.line ? `${base} ${p.line}` : base;
      const specs = p.specs.slice(0, 3).map(specValue).join(" · ");
      return specs ? t("auto.withSpecs", { name, specs }) : t("auto.noSpecs", { name });
    },
    /** Sentences ticked in the admin (Catalog.highlights), in the current language. */
    highlights: (p: Product) => (p.highlights ?? []).map((h) => t(`highlights.${h}`)),
  };
}

export type CatalogText = Awaited<ReturnType<typeof getCatalogText>>;
