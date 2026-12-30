// Données de départ, lancées par `payload run src/seed.ts` (à chaque build).
// Ne fait rien si le catalogue contient déjà des catégories : les modifications de l'admin ne sont jamais écrasées.
import { getPayload } from "payload";
import config from "@payload-config";

// Prix fournisseur. Marge de départ : 20 000 F par téléphone (demandée par le propriétaire, modifiable dans l'admin).
const PHONE_MARGIN = 20000;
const iphones: [string, string, number, boolean][] = [
  ["iPhone 12", "128 Go", 60000, false],
  ["iPhone 13", "128 Go", 65000, false],
  ["iPhone 13", "256 Go", 75000, false],
  ["iPhone 13 Pro Max", "128 Go", 95000, false],
  ["iPhone 13 Pro Max", "256 Go", 105000, false],
  ["iPhone 14", "128 Go", 80000, true],
  ["iPhone 14", "256 Go", 90000, true],
  ["iPhone 14 Pro", "128 Go", 115000, true],
  ["iPhone 14 Pro", "256 Go", 125000, true],
  ["iPhone 14 Pro Max", "128 Go", 130000, true],
  ["iPhone 14 Pro Max", "256 Go", 145000, true],
  ["iPhone 15", "128 Go", 120000, true],
  ["iPhone 15 Pro", "128 Go", 160000, true],
  ["iPhone 15 Pro", "256 Go", 175000, true],
  ["iPhone 15 Pro Max", "256 Go", 160000, true],
  ["iPhone 15 Pro Max", "512 Go", 195000, true],
  ["iPhone 16", "128 Go", 160000, true],
  ["iPhone 16 Plus", "128 Go", 180000, true],
  ["iPhone 16 Pro", "256 Go", 210000, true],
  ["iPhone 16 Pro Max", "256 Go", 225000, true],
  ["iPhone Air", "256 Go", 365000, true],
  ["iPhone 17 Pro", "256 Go", 350000, true],
  ["iPhone 17 Pro Max", "256 Go", 400000, true],
];

// Pixel : vendus avec SIM, donc pas de badge Wi-Fi only.
const pixels: [string, string, number][] = [
  ["Google Pixel 3", "64 Go", 76150],
  ["Google Pixel 4a", "128 Go", 94750],
  ["Google Pixel 4 XL", "64 Go", 94750],
  ["Google Pixel 4 XL", "128 Go", 104050],
  ["Google Pixel 6", "128 Go", 118000],
  ["Google Pixel 6", "256 Go", 127300],
];

// Fiches d'exemple : contenu et prix pas encore fixés.
const kits = [
  {
    model: "Kit Essentiel",
    contents: ["Station d'énergie portable environ 200 Wh", "1 lampe LED", "Recharge sur prise"],
    autonomy: "Jusqu'à 6 h pour box Wi-Fi, 1 lampe et 2 téléphones (estimation)",
  },
  {
    model: "Kit Confort",
    contents: [
      "Station d'énergie environ 350 Wh",
      "2 lampes LED",
      "Ventilateur 12 V",
      "Panneau solaire environ 100 W",
      "Recharge sur prise et au soleil",
    ],
    autonomy: "Jusqu'à 6 h avec le ventilateur (estimation)",
  },
  {
    model: "Kit Pro",
    contents: ["Station d'énergie 500 Wh ou plus", "Contenu à définir"],
    autonomy: "À définir",
  },
];

const featuredModels = new Set(["iPhone 14", "iPhone 15", "iPhone 16", "Google Pixel 6"]);

const payload = await getPayload({ config });

const existing = await payload.count({ collection: "categories" });
if (existing.totalDocs > 0) {
  payload.logger.info("Catalogue déjà rempli : seed ignoré.");
  process.exit(0);
}

await payload.updateGlobal({
  slug: "settings",
  data: { shopName: "Norts Shop", warrantyText: "Garantie 7 jours", whatsappNumber: "" },
});

const phones = await payload.create({
  collection: "categories",
  data: {
    name: "Téléphones",
    slug: "telephones",
    kind: "PHONE",
    position: 0,
    intro:
      "iPhone « Wi-Fi only » et Google Pixel vérifiés, à petit prix. Les iPhone Wi-Fi only n'acceptent pas de carte SIM : ils fonctionnent uniquement en Wi-Fi.",
  },
});
const kitCat = await payload.create({
  collection: "categories",
  data: {
    name: "Kits anti-coupure",
    slug: "kits-anti-coupure",
    kind: "KIT",
    position: 1,
    intro: "Gardez votre box Wi-Fi, vos lampes et vos téléphones allumés pendant les coupures de courant.",
  },
});

const seen = new Set<string>();
const featured = (model: string, inStock: boolean) => {
  if (!inStock || !featuredModels.has(model) || seen.has(model)) return false;
  seen.add(model);
  return true;
};

let position = 0;
for (const [model, storage, costPrice, inStock] of iphones) {
  await payload.create({
    collection: "products",
    data: { category: phones.id, brand: "Apple", model, storage: storage as never, wifiOnly: true, costPrice, margin: PHONE_MARGIN, inStock, featured: featured(model, inStock), position: position++ },
  });
}
for (const [model, storage, costPrice] of pixels) {
  await payload.create({
    collection: "products",
    data: { category: phones.id, brand: "Google", model, storage: storage as never, wifiOnly: false, costPrice, margin: PHONE_MARGIN, inStock: true, featured: featured(model, true), position: position++ },
  });
}
position = 0;
for (const kit of kits) {
  await payload.create({
    collection: "products",
    data: { category: kitCat.id, model: kit.model, contents: kit.contents.join("\n"), autonomy: kit.autonomy, isSample: true, costPrice: 0, margin: 0, inStock: true, position: position++ },
  });
}

payload.logger.info("Catalogue de départ créé.");
process.exit(0);
