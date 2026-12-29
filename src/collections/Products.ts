import type { CollectionConfig, FieldAccess } from "payload";
import { MAX_PHOTOS } from "../lib/format";

// Prix fournisseur et marge : visibles seulement pour un administrateur connecté.
const adminOnly: FieldAccess = ({ req }) => Boolean(req.user);

const STORAGES = ["64 Go", "128 Go", "256 Go", "512 Go", "1 To"];

// Un produit du catalogue. Prix de vente affiché = prix fournisseur + marge.
export const Products: CollectionConfig = {
  slug: "products",
  labels: { singular: "Produit", plural: "Produits" },
  admin: {
    useAsTitle: "title",
    group: "Catalogue",
    defaultColumns: ["title", "category", "costPrice", "margin", "inStock"],
    listSearchableFields: ["title", "model", "brand"],
  },
  // Lecture publique, sauf prix fournisseur et marge (voir adminOnly) : le site calcule le prix
  // de vente côté serveur et n'envoie que lui au navigateur.
  access: { read: () => true },
  defaultSort: "position",
  hooks: {
    beforeChange: [
      ({ data }) => {
        // Titre lisible dans l'admin : "iPhone 14 128 Go".
        data.title = [data.model, data.storage].filter(Boolean).join(" ");
        return data;
      },
    ],
  },
  fields: [
    { name: "title", type: "text", admin: { hidden: true } },
    {
      name: "category",
      label: "Catégorie",
      type: "relationship",
      relationTo: "categories",
      required: true,
      index: true,
    },
    { name: "model", label: "Nom du produit", type: "text", required: true, admin: { placeholder: "ex : iPhone 14 Pro" } },
    {
      type: "row",
      fields: [
        { name: "costPrice", label: "Prix fournisseur ou d'achat (F)", type: "number", required: true, min: 0, defaultValue: 0, access: { read: adminOnly } },
        { name: "margin", label: "Marge (F)", type: "number", min: 0, defaultValue: 0, access: { read: adminOnly } },
      ],
    },
    {
      name: "inStock",
      label: "En stock",
      type: "checkbox",
      defaultValue: true,
      admin: { description: "Décochez pour afficher « ÉPUISÉ » (le produit reste visible)." },
    },
    {
      name: "photos",
      label: `Photos (jusqu'à ${MAX_PHOTOS}, la première est la photo principale)`,
      type: "upload",
      relationTo: "media",
      hasMany: true,
      maxRows: MAX_PHOTOS,
    },
    {
      type: "collapsible",
      label: "Téléphone",
      admin: { description: "Pour les catégories de type Téléphone." },
      fields: [
        {
          type: "row",
          fields: [
            { name: "brand", label: "Marque", type: "text", admin: { placeholder: "Apple, Google, Samsung…" } },
            {
              name: "storage",
              label: "Stockage",
              type: "select",
              options: STORAGES.map((s) => ({ label: s, value: s })),
              admin: { description: "Vide = à préciser" },
            },
          ],
        },
        { name: "wifiOnly", label: "Badge « Wi-Fi only » (sans carte SIM)", type: "checkbox", defaultValue: false },
      ],
    },
    {
      type: "collapsible",
      label: "Kit",
      admin: { description: "Pour les catégories de type Kit.", initCollapsed: true },
      fields: [
        { name: "contents", label: "Contenu du kit (une ligne par élément)", type: "textarea" },
        { name: "autonomy", label: "Autonomie", type: "text" },
      ],
    },
    { name: "note", label: "Remarque affichée sous le nom (optionnel)", type: "text" },
    {
      name: "featured",
      label: "À la une sur l'accueil",
      type: "checkbox",
      defaultValue: false,
      admin: { position: "sidebar" },
    },
    {
      name: "isSample",
      label: "Fiche d'exemple",
      type: "checkbox",
      defaultValue: false,
      admin: { position: "sidebar", description: "Badge « Exemple » tant qu'il n'y a pas de prix." },
    },
    { name: "position", label: "Ordre d'affichage", type: "number", defaultValue: 0, admin: { position: "sidebar" } },
  ],
};
