import type { CollectionConfig } from "payload";
import { slugify } from "../lib/format";

export const Categories: CollectionConfig = {
  slug: "categories",
  labels: { singular: "Catégorie", plural: "Catégories" },
  admin: {
    useAsTitle: "name",
    group: "Catalogue",
    defaultColumns: ["name", "kind", "position", "slug"],
  },
  access: { read: () => true },
  defaultSort: "position",
  fields: [
    { name: "name", label: "Nom", type: "text", required: true },
    {
      name: "slug",
      label: "Adresse de la page",
      type: "text",
      unique: true,
      index: true,
      admin: { position: "sidebar", description: "Laisser vide : rempli à partir du nom. La page sera /categorie/<adresse>." },
      hooks: {
        beforeValidate: [({ value, data }) => slugify(value || data?.name || "")],
      },
    },
    {
      name: "kind",
      label: "Type de fiche produit",
      type: "select",
      required: true,
      defaultValue: "PHONE",
      options: [
        { label: "Téléphone (marque, stockage, Wi-Fi only)", value: "PHONE" },
        { label: "Kit (contenu, autonomie)", value: "KIT" },
      ],
    },
    { name: "intro", label: "Texte de présentation", type: "textarea" },
    { name: "cover", label: "Photo de la catégorie", type: "upload", relationTo: "media" },
    {
      name: "position",
      label: "Ordre d'affichage",
      type: "number",
      defaultValue: 0,
      admin: { position: "sidebar" },
    },
  ],
};
