import type { GlobalConfig } from "payload";

export const Settings: GlobalConfig = {
  slug: "settings",
  label: "Réglages de la boutique",
  admin: { group: "Réglages" },
  access: { read: () => true },
  fields: [
    { name: "shopName", label: "Nom de la boutique", type: "text", required: true, defaultValue: "Norts Shop" },
    {
      name: "whatsappNumber",
      label: "Numéro WhatsApp de la boutique",
      type: "text",
      admin: { description: "Chiffres seulement, indicatif sans + (ex : 229XXXXXXXX). Vide : le client choisit le contact." },
      validate: (v: string | null | undefined) => !v || /^\d{6,15}$/.test(v) || "Chiffres seulement, 6 à 15",
    },
    { name: "warrantyText", label: "Texte de garantie", type: "text", defaultValue: "Garantie 7 jours" },
    {
      name: "freeDeliveryCities",
      label: "Villes où la livraison est gratuite",
      type: "array",
      admin: { description: "Vide : Cotonou, Calavi, Porto-Novo et Ouidah. Ailleurs, les frais sont à confirmer sur WhatsApp." },
      fields: [{ name: "city", label: "Ville", type: "text", required: true }],
    },
  ],
};
