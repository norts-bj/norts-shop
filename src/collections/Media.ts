import type { CollectionConfig } from "payload";

// Photos (produits et catégories). Les fichiers vont sur Vercel Blob.
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Photo", plural: "Photos" },
  admin: { group: "Catalogue" },
  access: { read: () => true },
  upload: {
    mimeTypes: ["image/*"],
    // Réduit l'original à 1200 px de large au maximum.
    resizeOptions: { width: 1200, withoutEnlargement: true },
    formatOptions: { format: "webp", options: { quality: 82 } },
    imageSizes: [
      { name: "card", width: 600, height: 600, position: "centre", formatOptions: { format: "webp", options: { quality: 80 } } },
    ],
    adminThumbnail: "card",
  },
  fields: [{ name: "alt", label: "Description (optionnel)", type: "text" }],
};
