import type { Kind } from "./format";

// Produit tel qu'envoyé au navigateur.
export type ProductView = {
  id: string;
  categoryId: string;
  kind: Kind;
  brand: string | null;
  model: string;
  storage: string | null;
  wifiOnly: boolean;
  contents: string[];
  autonomy: string | null;
  isSample: boolean;
  featured: boolean;
  price: number; // prix de vente = prix fournisseur + marge
  inStock: boolean;
  note: string | null;
  photos: string[];
  // Envoyés seulement en mode admin.
  costPrice?: number;
  margin?: number;
};

export type CategoryView = {
  id: string;
  slug: string;
  name: string;
  intro: string | null;
  coverUrl: string | null;
  kind: Kind;
  position: number;
  productCount: number;
};

// Ce dont le panier a besoin pour chaque produit.
export type CartIndexItem = {
  id: string;
  label: string;
  price: number;
  inStock: boolean;
  wifiOnly: boolean;
};

export type Settings = {
  shopName: string;
  warrantyText: string;
  whatsappNumber: string;
};
