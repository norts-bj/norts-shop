import type { CollectionConfig } from "payload";

// Comptes qui peuvent entrer dans l'admin (/admin). Le premier est créé à la première visite.
export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Administrateur", plural: "Administrateurs" },
  admin: { useAsTitle: "email", group: "Réglages" },
  auth: { tokenExpiration: 7 * 24 * 60 * 60, maxLoginAttempts: 5, lockTime: 15 * 60 * 1000 },
  fields: [{ name: "name", label: "Nom", type: "text" }],
};
