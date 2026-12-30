# Norts Shop

Catalogue en ligne de Norts Shop (téléphones, dont iPhone « Wi-Fi only », et kits anti-coupure).
Pas de paiement en ligne : le panier envoie la commande par WhatsApp.

- Next.js 16 (App Router, TypeScript), hébergé sur Vercel
- Payload CMS 3 pour l'administration (`/admin`), intégré au même projet
- PostgreSQL chez Neon (`@payloadcms/db-postgres`)
- Photos sur Vercel Blob, store **public** (`@payloadcms/storage-vercel-blob`)

## Pages

- `/` : les catégories, puis les produits « À la une »
- `/categorie/<adresse>` : présentation de la catégorie et ses produits, avec filtres
- `/admin` : l'administration Payload, en français

## Administration (Payload)

- **Produits** : catégorie, nom, prix fournisseur, marge, en stock, jusqu'à 6 photos (la première est
  la principale), champs Téléphone (marque, stockage, Wi-Fi only) ou Kit (contenu, autonomie), remarque,
  « À la une », « Fiche d'exemple », ordre.
- **Catégories** : nom, adresse de la page, type de fiche (Téléphone ou Kit), texte de présentation,
  photo, ordre.
- **Réglages de la boutique** : numéro WhatsApp, nom de la boutique, texte de garantie.
- **Administrateurs** : les comptes qui peuvent entrer dans l'admin.

Prix de vente affiché = prix fournisseur + marge. Un prix de vente à 0 affiche « Prix à venir ».
Le prix fournisseur et la marge ne sont jamais envoyés aux visiteurs.

## Déployer sur Vercel

1. Importer ce dépôt dans Vercel (Add New > Project).
2. Onglet **Storage** du projet :
   - **Neon** (Postgres) : créer une base et la relier au projet, pour Production et Preview. Vercel ajoute
     `DATABASE_URL` et `DATABASE_URL_UNPOOLED` (un préfixe éventuel, ex. `STORAGE_DATABASE_URL`, est accepté).
   - **Blob** : créer un store en accès **Public** et le relier. Vercel ajoute `BLOB_READ_WRITE_TOKEN`.
3. **Settings > Environment Variables** : ajouter `PAYLOAD_SECRET` (longue chaîne aléatoire, 32 caractères ou plus).
4. Redéployer (une variable ajoutée ne sert qu'aux déploiements suivants). Si une variable manque, le
   build s'arrête avec un message qui dit laquelle. Le build crée les tables (`payload migrate`) et remplit le catalogue de départ
   (seulement si la base est vide).
5. Ouvrir tout de suite `https://<ton-site>/admin` et créer le premier compte administrateur
   (tant qu'aucun compte n'existe, le premier visiteur de `/admin` peut le créer).

## En local

```bash
cp .env.example .env   # puis remplir DATABASE_URL et PAYLOAD_SECRET
npm install
npx payload migrate
npm run db:seed
npm run dev
```

Sans `BLOB_READ_WRITE_TOKEN`, les photos sont enregistrées dans le dossier `media/`.

Après un changement de collection : `npx payload migrate:create <nom>` puis commit du fichier créé dans
`src/migrations`.
