// Fonctions partagées par le serveur et le navigateur.

export function formatPrice(n: number) {
  return `${Math.round(n || 0).toLocaleString("fr-FR")} F`;
}

export type Kind = "PHONE" | "KIT";

export function productLabel(p: { model: string; storage?: string | null; kind: Kind }) {
  return p.kind === "PHONE" && p.storage ? `${p.model} ${p.storage}` : p.model;
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const MAX_PHOTOS = 6;
