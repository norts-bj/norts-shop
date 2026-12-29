import "server-only";
import { connection } from "next/server";
import { db } from "./db";
import { productLabel } from "./format";
import type { CartIndexItem, CategoryView, ProductView, Settings } from "./types";
import type { Prisma } from "@/generated/prisma/client";

// Lectures de la base. connection() : on lit à chaque requête, jamais pendant le build,
// pour que les changements de l'admin soient visibles tout de suite.

const productInclude = {
  photos: { orderBy: { position: "asc" } },
  category: { select: { kind: true } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toView(p: ProductRow, admin: boolean): ProductView {
  return {
    id: p.id,
    categoryId: p.categoryId,
    kind: p.category.kind,
    brand: p.brand,
    model: p.model,
    storage: p.storage,
    wifiOnly: p.wifiOnly,
    contents: p.contents,
    autonomy: p.autonomy,
    isSample: p.isSample,
    featured: p.featured,
    price: p.costPrice + p.margin,
    inStock: p.inStock,
    note: p.note,
    photos: p.photos.map((ph) => ph.url),
    ...(admin ? { costPrice: p.costPrice, margin: p.margin } : {}),
  };
}

export async function getSettings(): Promise<Settings> {
  await connection();
  const rows = await db.setting.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    shopName: map.shopName || "Norts Shop",
    warrantyText: map.warrantyText || "Garantie 7 jours",
    whatsappNumber: map.whatsappNumber || "",
  };
}

export async function getCategories(): Promise<CategoryView[]> {
  await connection();
  const rows = await db.category.findMany({
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    intro: c.intro,
    coverUrl: c.coverUrl,
    kind: c.kind,
    position: c.position,
    productCount: c._count.products,
  }));
}

export async function getCategoryBySlug(slug: string) {
  await connection();
  return db.category.findUnique({ where: { slug } });
}

export async function getProducts(
  where: { categoryId?: string; featured?: boolean },
  admin: boolean,
): Promise<ProductView[]> {
  await connection();
  const rows = await db.product.findMany({
    where,
    include: productInclude,
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((p) => toView(p, admin));
}

export async function getCartIndex(): Promise<CartIndexItem[]> {
  await connection();
  const rows = await db.product.findMany({
    select: {
      id: true,
      model: true,
      storage: true,
      wifiOnly: true,
      inStock: true,
      costPrice: true,
      margin: true,
      category: { select: { kind: true } },
    },
  });
  return rows.map((p) => ({
    id: p.id,
    label: productLabel({ model: p.model, storage: p.storage, kind: p.category.kind }),
    price: p.costPrice + p.margin,
    inStock: p.inStock,
    wifiOnly: p.wifiOnly,
  }));
}

export async function getBrands(): Promise<string[]> {
  await connection();
  const rows = await db.product.findMany({
    where: { brand: { not: null } },
    distinct: ["brand"],
    select: { brand: true },
    orderBy: { brand: "asc" },
  });
  return rows.map((r) => r.brand!).filter(Boolean);
}
