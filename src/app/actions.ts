"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkPassword, clearSession, createSession, requireAdmin } from "@/lib/session";
import { MAX_PHOTOS, slugify } from "@/lib/format";

// Toutes les écritures passent par ici et vérifient la session admin côté serveur.

export type ActionResult = { ok: true; message: string } | { ok: false; message: string };

const fail = (message: string): ActionResult => ({ ok: false, message });

function refresh() {
  revalidatePath("/", "layout");
}

// Seules les adresses de Vercel Blob sont acceptées pour les photos.
function isBlobUrl(u: string) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" && url.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

async function deleteBlobs(urls: string[]) {
  const list = urls.filter(isBlobUrl);
  if (!list.length || !process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    await del(list);
  } catch (e) {
    console.error("Suppression Blob impossible", e);
  }
}

/* ---------- Connexion admin ---------- */

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnue";
}

export async function login(password: string): Promise<ActionResult> {
  const ip = await clientIp();
  const since = new Date(Date.now() - WINDOW_MS);
  const fails = await db.loginAttempt.count({ where: { ip, createdAt: { gte: since } } });
  if (fails >= MAX_FAILS) return fail("Trop d'essais. Réessayez dans 15 minutes.");

  if (typeof password !== "string" || !checkPassword(password)) {
    await db.loginAttempt.create({ data: { ip } });
    // Ménage : on oublie les essais de plus d'un jour.
    await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86400000) } } });
    return fail("Mot de passe incorrect.");
  }
  await db.loginAttempt.deleteMany({ where: { ip } });
  await createSession();
  refresh();
  return { ok: true, message: "Mode admin activé" };
}

export async function logout(): Promise<ActionResult> {
  await clearSession();
  refresh();
  return { ok: true, message: "Mode admin désactivé" };
}

/* ---------- Produits ---------- */

const price = z.coerce.number().int("Prix en nombre entier").min(0, "Prix positif").max(100_000_000);
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => v || null);

const productSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1, "Choisissez une catégorie"),
  brand: optText(40),
  model: z.string().trim().min(1, "Le nom du produit est obligatoire").max(80),
  storage: optText(20),
  wifiOnly: z.boolean(),
  contents: z.array(z.string().trim().max(120)).max(20),
  autonomy: optText(160),
  isSample: z.boolean(),
  featured: z.boolean(),
  costPrice: price,
  margin: price,
  inStock: z.boolean(),
  note: optText(120),
  photos: z.array(z.string()).max(MAX_PHOTOS, `${MAX_PHOTOS} photos maximum`),
});

export type ProductInput = z.input<typeof productSchema>;

export async function saveProduct(input: ProductInput): Promise<ActionResult & { id?: string }> {
  await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Données invalides");
  const d = parsed.data;
  if (d.photos.some((u) => !isBlobUrl(u))) return fail("Photo invalide.");

  const category = await db.category.findUnique({ where: { id: d.categoryId } });
  if (!category) return fail("Catégorie introuvable.");
  const isKit = category.kind === "KIT";

  const fields = {
    categoryId: d.categoryId,
    model: d.model,
    brand: isKit ? null : d.brand,
    storage: isKit ? null : d.storage,
    wifiOnly: isKit ? false : d.wifiOnly,
    contents: isKit ? d.contents.filter(Boolean) : [],
    autonomy: isKit ? d.autonomy : null,
    isSample: d.isSample,
    featured: d.featured,
    costPrice: d.costPrice,
    margin: d.margin,
    inStock: d.inStock,
    note: d.note,
  };
  const photoRows = d.photos.map((url, position) => ({ url, position }));

  if (d.id) {
    const existing = await db.product.findUnique({ where: { id: d.id }, include: { photos: true } });
    if (!existing) return fail("Produit introuvable.");
    await db.$transaction([
      db.photo.deleteMany({ where: { productId: d.id } }),
      db.product.update({ where: { id: d.id }, data: { ...fields, photos: { create: photoRows } } }),
    ]);
    await deleteBlobs(existing.photos.map((p) => p.url).filter((u) => !d.photos.includes(u)));
    refresh();
    return { ok: true, message: "Modifications enregistrées", id: d.id };
  }

  const last = await db.product.aggregate({ where: { categoryId: d.categoryId }, _max: { position: true } });
  const created = await db.product.create({
    data: { ...fields, position: (last._max.position ?? -1) + 1, photos: { create: photoRows } },
  });
  refresh();
  return { ok: true, message: `${d.model} ajouté`, id: created.id };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  await requireAdmin();
  const existing = await db.product.findUnique({ where: { id: String(id) }, include: { photos: true } });
  if (!existing) return fail("Produit introuvable.");
  await db.product.delete({ where: { id: existing.id } });
  await deleteBlobs(existing.photos.map((p) => p.url));
  refresh();
  return { ok: true, message: "Produit supprimé" };
}

/* ---------- Catégories ---------- */

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Le nom de la catégorie est obligatoire").max(60),
  slug: z.string().trim().max(60).optional(),
  intro: optText(600),
  coverUrl: z.string().optional().nullable(),
  kind: z.enum(["PHONE", "KIT"]),
  position: z.coerce.number().int().min(0).max(999),
});

export type CategoryInput = z.input<typeof categorySchema>;

export async function saveCategory(input: CategoryInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Données invalides");
  const d = parsed.data;
  const slug = slugify(d.slug || d.name);
  if (!slug) return fail("Adresse de la catégorie invalide.");
  const coverUrl = d.coverUrl || null;
  if (coverUrl && !isBlobUrl(coverUrl)) return fail("Photo invalide.");

  const clash = await db.category.findUnique({ where: { slug } });
  if (clash && clash.id !== d.id) return fail("Une autre catégorie utilise déjà cette adresse.");

  const data = { name: d.name, slug, intro: d.intro, coverUrl, kind: d.kind, position: d.position };
  if (d.id) {
    const existing = await db.category.findUnique({ where: { id: d.id } });
    if (!existing) return fail("Catégorie introuvable.");
    await db.category.update({ where: { id: d.id }, data });
    if (existing.coverUrl && existing.coverUrl !== coverUrl) await deleteBlobs([existing.coverUrl]);
    refresh();
    return { ok: true, message: "Catégorie enregistrée" };
  }
  await db.category.create({ data });
  refresh();
  return { ok: true, message: `Catégorie « ${d.name} » ajoutée` };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireAdmin();
  const existing = await db.category.findUnique({
    where: { id: String(id) },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) return fail("Catégorie introuvable.");
  if (existing._count.products > 0)
    return fail("Cette catégorie contient encore des produits : supprimez-les ou déplacez-les d'abord.");
  await db.category.delete({ where: { id: existing.id } });
  if (existing.coverUrl) await deleteBlobs([existing.coverUrl]);
  refresh();
  return { ok: true, message: "Catégorie supprimée" };
}

/* ---------- Réglages ---------- */

const settingsSchema = z.object({
  shopName: z.string().trim().min(1, "Nom de la boutique obligatoire").max(60),
  warrantyText: z.string().trim().max(160),
  whatsappNumber: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().max(15, "Numéro trop long")),
});

export type SettingsInput = z.input<typeof settingsSchema>;

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Données invalides");
  await db.$transaction(
    Object.entries(parsed.data).map(([key, value]) =>
      db.setting.upsert({ where: { key }, update: { value }, create: { key, value } }),
    ),
  );
  refresh();
  return { ok: true, message: "Réglages enregistrés" };
}
