"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import { formatPrice, OTHER_CITY, productLabel } from "@/lib/format";
import { getSettings } from "@/lib/catalog";
import type { Category } from "@/payload-types";

// Enregistre la commande du panier avant d'ouvrir WhatsApp.
// Les prix et la disponibilité sont relus en base : on ne fait jamais confiance au navigateur.

type CartLine = { id: string; qty: number };
export type OrderResult =
  | { ok: true; orderNumber: string; message: string; waLink: string }
  | { ok: false; error: string };

const MAX_LINES = 20;
const MAX_QTY = 20;
const MAX_ORDERS_PER_WINDOW = 5;
const WINDOW_MS = 10 * 60 * 1000;

export async function createOrder(cart: CartLine[], city: string, otherCity = ""): Promise<OrderResult> {
  if (!Array.isArray(cart) || cart.length === 0) return { ok: false, error: "Votre panier est vide." };
  const lines = cart
    .slice(0, MAX_LINES)
    .map((l) => ({ id: Number(l?.id), qty: Math.min(MAX_QTY, Math.floor(Number(l?.qty))) }))
    .filter((l) => Number.isInteger(l.id) && l.id > 0 && l.qty >= 1);
  if (!lines.length) return { ok: false, error: "Votre panier est vide." };

  const settings = await getSettings();
  const freeCity = settings.freeDeliveryCities.find((c) => c === city);
  const other = String(otherCity || "").trim().slice(0, 60);
  if (!freeCity && city !== OTHER_CITY) return { ok: false, error: "Choisissez la ville de livraison." };
  const deliveryCity = freeCity || other || "Autre ville";

  const payload = await getPayload({ config });

  // Limite simple : 5 commandes par appareil toutes les 10 minutes.
  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnue";
  const ipHash = createHash("sha256").update(`${process.env.PAYLOAD_SECRET}:${ip}`).digest("hex").slice(0, 32);
  const recent = await payload.count({
    collection: "orders",
    where: { ipHash: { equals: ipHash }, createdAt: { greater_than: new Date(Date.now() - WINDOW_MS).toISOString() } },
  });
  if (recent.totalDocs >= MAX_ORDERS_PER_WINDOW)
    return { ok: false, error: "Trop de commandes envoyées. Réessayez dans quelques minutes." };

  const { docs } = await payload.find({
    collection: "products",
    where: { id: { in: lines.map((l) => l.id) } },
    depth: 1,
    limit: MAX_LINES,
  });

  const items = lines.flatMap((l) => {
    const p = docs.find((d) => d.id === l.id);
    if (!p || p.inStock === false) return [];
    const unitPrice = (p.costPrice || 0) + (p.margin || 0);
    if (unitPrice <= 0) return [];
    const kind = (p.category as Category)?.kind === "KIT" ? "KIT" : "PHONE";
    const label = productLabel({ model: p.model, storage: p.storage, kind });
    return [{ product: p.id, label, quantity: l.qty, unitPrice, wifiOnly: kind === "PHONE" && !!p.wifiOnly }];
  });
  if (!items.length) return { ok: false, error: "Les produits de votre panier ne sont plus disponibles." };

  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const created = await payload.create({
    collection: "orders",
    data: {
      status: "new",
      items: items.map((i) => ({ product: i.product, label: i.label, quantity: i.quantity, unitPrice: i.unitPrice })),
      total,
      deliveryCity,
      freeDelivery: Boolean(freeCity),
      ipHash,
    },
  });
  const orderNumber = `NS-${String(created.id).padStart(4, "0")}`;
  await payload.update({ collection: "orders", id: created.id, data: { orderNumber } });

  const message = [
    `Bonjour ${settings.shopName}, je souhaite commander (commande ${orderNumber}) :`,
    ...items.map(
      (i) => `• ${i.quantity} × ${i.label}${i.wifiOnly ? " (Wi-Fi only)" : ""} : ${formatPrice(i.unitPrice * i.quantity)}`,
    ),
    `Total : ${formatPrice(total)}`,
    freeCity
      ? `Livraison à ${deliveryCity} : gratuite`
      : `Livraison à ${deliveryCity} : frais à confirmer sur WhatsApp`,
    "Merci de me confirmer la disponibilité et la livraison.",
  ].join("\n");
  const waLink = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(message)}`;
  return { ok: true, orderNumber, message, waLink };
}
