import type { Access, CollectionConfig } from "payload";

const loggedIn: Access = ({ req }) => Boolean(req.user);

// Commandes passées depuis le panier. Créées par le site (côté serveur, prix recalculés),
// jamais par l'API publique ; lisibles et modifiables seulement par un administrateur.
export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { singular: "Commande", plural: "Commandes" },
  admin: {
    useAsTitle: "orderNumber",
    group: "Ventes",
    defaultColumns: ["orderNumber", "status", "total", "deliveryCity", "createdAt"],
    listSearchableFields: ["orderNumber", "customerName", "customerPhone"],
  },
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: "-createdAt",
  fields: [
    {
      type: "row",
      fields: [
        { name: "orderNumber", label: "N° de commande", type: "text", index: true, admin: { readOnly: true } },
        {
          name: "status",
          label: "Statut",
          type: "select",
          required: true,
          defaultValue: "new",
          options: [
            { label: "Nouvelle", value: "new" },
            { label: "Payée", value: "paid" },
            { label: "Livrée", value: "delivered" },
            { label: "Annulée", value: "cancelled" },
          ],
        },
      ],
    },
    {
      name: "items",
      label: "Articles",
      type: "array",
      fields: [
        {
          type: "row",
          fields: [
            { name: "label", label: "Produit", type: "text", required: true },
            { name: "quantity", label: "Quantité", type: "number", required: true, min: 1 },
            { name: "unitPrice", label: "Prix unitaire (F)", type: "number", required: true, min: 0 },
          ],
        },
        { name: "product", label: "Fiche produit", type: "relationship", relationTo: "products" },
      ],
    },
    { name: "total", label: "Total (F)", type: "number", required: true, min: 0 },
    {
      type: "row",
      fields: [
        { name: "deliveryCity", label: "Ville de livraison", type: "text" },
        { name: "freeDelivery", label: "Livraison gratuite", type: "checkbox", defaultValue: false },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "customerName", label: "Nom du client", type: "text" },
        { name: "customerPhone", label: "Téléphone du client", type: "text" },
      ],
    },
    { name: "notes", label: "Notes", type: "textarea" },
    // Empreinte de l'adresse IP, pour limiter les envois répétés (jamais l'adresse elle-même).
    { name: "ipHash", type: "text", index: true, admin: { hidden: true } },
  ],
};
