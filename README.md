# Norts Shop

Catalogue en ligne de Norts Shop (téléphones, dont iPhone « Wi-Fi only », et kits anti-coupure).
Pas de paiement en ligne : le panier envoie la commande par WhatsApp.

- Next.js 16 (App Router, TypeScript), hébergé sur Vercel
- PostgreSQL chez Neon, via Prisma 7
- Photos sur Vercel Blob (store **public**)
- Mode admin protégé par un mot de passe (variable `ADMIN_PASSWORD`)

## Pages

- `/` : les catégories, puis les produits « À la une »
- `/categorie/<adresse>` : présentation de la catégorie et ses produits, avec filtres

Le bouton « Mode admin » ouvre un panneau fixé en bas de l'écran : ajouter ou modifier un produit
(toucher une carte), gérer les catégories (nom, texte, photo, type de fiche Téléphone ou Kit), réglages
(numéro WhatsApp, nom de la boutique, texte de garantie).

Prix de vente affiché = prix fournisseur + marge. Un prix de vente à 0 affiche « Prix à venir ».

## Déployer sur Vercel

1. Importer ce dépôt dans Vercel (Add New > Project).
2. Dans le projet Vercel, onglet **Storage** :
   - **Neon** (Postgres) : créer une base et la relier au projet. Vercel ajoute `DATABASE_URL` et `DATABASE_URL_UNPOOLED`.
   - **Blob** : créer un store en accès **Public** et le relier au projet. Vercel ajoute `BLOB_READ_WRITE_TOKEN`.
3. **Settings > Environment Variables** : ajouter
   - `ADMIN_PASSWORD` : le mot de passe du mode admin
   - `SESSION_SECRET` : une longue chaîne aléatoire (32 caractères ou plus)
4. Redéployer (Deployments > ⋯ > Redeploy).

Le build lance tout seul `prisma migrate deploy` (création des tables) puis le seed, qui ne remplit la
base que si elle est vide : les modifications faites dans l'admin ne sont jamais écrasées.

## En local

```bash
cp .env.example .env   # puis remplir les valeurs
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

L'envoi de photos demande un `BLOB_READ_WRITE_TOKEN` valide.
