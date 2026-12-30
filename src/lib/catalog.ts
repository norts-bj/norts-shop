import "server-only";
import { getPayload } from "payload";
import config from "@payload-config";
import { productLabel, type Kind } from "./format";
import type { CartIndexItem, CategoryView, ProductView, Settings } from "./types";
import type { Category, Media, Product } from "@/payload-types";

// Lectures du catalogue via l'API locale de Payload (sans passer par le réseau).
// Le prix fournisseur et la marge restent ici : le navigateur ne reçoit que le prix de vente.

const payload = () => getPayload({ config });

function mediaUrl(m: number | Media | null | undefined, size?: "card") {
  if (!m || typeof m === "number") return null;
  return (size && m.sizes?.[size]?.url) || m.url || null;
}

function kindOf(c: number | Category | null | undefined): Kind {
  return c && typeof c === "object" && c.kind === "KIT" ? "KIT" : "PHONE";
}

function toView(p: Product): ProductView {
  const kind = kindOf(p.category);
  return {
    id: String(p.id),
    categoryId: String(typeof p.category === "object" ? p.category.id : p.category),
    kind,
    brand: kind === "PHONE" ? p.brand || null : null,
    model: p.model,
    storage: kind === "PHONE" ? p.storage || null : null,
    wifiOnly: kind === "PHONE" && !!p.wifiOnly,
    contents: kind === "KIT" ? (p.contents || "").split("\n").map((s) => s.trim()).filter(Boolean) : [],
    autonomy: kind === "KIT" ? p.autonomy || null : null,
    isSample: !!p.isSample,
    featured: !!p.featured,
    price: (p.costPrice || 0) + (p.margin || 0),
    inStock: p.inStock !== false,
    note: p.note || null,
    photos: (p.photos || []).map((m) => mediaUrl(m, "card")).filter((u): u is string => !!u),
  };
}

// Numéro WhatsApp de la boutique (Bénin, format à 10 chiffres avec 01), utilisé tant que
// le réglage de l'admin est vide. Un numéro saisi dans l'admin passe toujours devant.
const DEFAULT_WHATSAPP = "2290166325353";
// Villes où la livraison est gratuite, tant que la liste de l'admin est vide.
const DEFAULT_FREE_CITIES = ["Cotonou", "Calavi", "Porto-Novo", "Ouidah"];

export async function getSettings(): Promise<Settings> {
  const s = await (await payload()).findGlobal({ slug: "settings" });
  return {
    shopName: s.shopName || "Norts Shop",
    warrantyText: s.warrantyText || "",
    whatsappNumber: (s.whatsappNumber || "").replace(/\D/g, "") || DEFAULT_WHATSAPP,
    freeDeliveryCities: (() => {
      const list = (s.freeDeliveryCities || []).map((c) => c.city.trim()).filter(Boolean);
      return list.length ? list : DEFAULT_FREE_CITIES;
    })(),
  };
}

export async function getCategories(): Promise<CategoryView[]> {
  const p = await payload();
  const { docs } = await p.find({ collection: "categories", sort: "position", limit: 100, depth: 1 });
  return Promise.all(
    docs.map(async (c) => ({
      id: String(c.id),
      slug: c.slug || String(c.id),
      name: c.name,
      intro: c.intro || null,
      coverUrl: mediaUrl(c.cover),
      kind: kindOf(c),
      position: c.position || 0,
      productCount: (await p.count({ collection: "products", where: { category: { equals: c.id } } })).totalDocs,
    })),
  );
}

export async function getCategoryBySlug(slug: string) {
  const { docs } = await (await payload()).find({
    collection: "categories",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  });
  const c = docs[0];
  if (!c) return null;
  return { id: c.id, name: c.name, intro: c.intro || null, coverUrl: mediaUrl(c.cover) };
}

export async function getProducts(where: { categoryId?: number; featured?: boolean }): Promise<ProductView[]> {
  const { docs } = await (await payload()).find({
    collection: "products",
    where: {
      ...(where.categoryId !== undefined ? { category: { equals: where.categoryId } } : {}),
      ...(where.featured ? { featured: { equals: true } } : {}),
    },
    sort: ["position", "createdAt"],
    limit: 500,
    depth: 1,
  });
  return docs.map(toView);
}

export async function getCartIndex(): Promise<CartIndexItem[]> {
  const { docs } = await (await payload()).find({ collection: "products", limit: 1000, depth: 1 });
  return docs.map((p) => {
    const v = toView(p);
    return { id: v.id, label: productLabel(v), price: v.price, inStock: v.inStock, wifiOnly: v.wifiOnly };
  });
}
