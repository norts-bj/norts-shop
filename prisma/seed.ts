// Données de départ. Ne fait rien si le catalogue contient déjà des catégories,
// pour pouvoir être relancé à chaque déploiement sans écraser les modifications.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Prix fournisseur (marge 0 : le propriétaire fixera ses prix de vente).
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
    contents: [
      "Station d'énergie portable environ 200 Wh",
      "1 lampe LED",
      "Recharge sur prise",
    ],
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

async function main() {
  const settings: Record<string, string> = {
    shopName: "Norts Shop",
    warrantyText: "Garantie 7 jours",
    whatsappNumber: "",
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.setting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  if ((await db.category.count()) > 0) {
    console.log("Catalogue déjà rempli : seed ignoré.");
    return;
  }

  const phones = await db.category.create({
    data: {
      slug: "telephones",
      name: "Téléphones",
      intro:
        "iPhone « Wi-Fi only » et Google Pixel vérifiés, à petit prix. Les iPhone Wi-Fi only n'acceptent pas de carte SIM : ils fonctionnent uniquement en Wi-Fi.",
      kind: "PHONE",
      position: 0,
    },
  });
  const kitCat = await db.category.create({
    data: {
      slug: "kits-anti-coupure",
      name: "Kits anti-coupure",
      intro:
        "Gardez votre box Wi-Fi, vos lampes et vos téléphones allumés pendant les coupures de courant.",
      kind: "KIT",
      position: 1,
    },
  });

  let pos = 0;
  const seenFeatured = new Set<string>();
  const isFeatured = (model: string, inStock: boolean) => {
    if (!inStock || !featuredModels.has(model) || seenFeatured.has(model)) return false;
    seenFeatured.add(model);
    return true;
  };

  for (const [model, storage, costPrice, inStock] of iphones) {
    await db.product.create({
      data: {
        categoryId: phones.id,
        brand: "Apple",
        model,
        storage,
        wifiOnly: true,
        costPrice,
        inStock,
        featured: isFeatured(model, inStock),
        position: pos++,
      },
    });
  }
  for (const [model, storage, costPrice] of pixels) {
    await db.product.create({
      data: {
        categoryId: phones.id,
        brand: "Google",
        model,
        storage,
        wifiOnly: false,
        costPrice,
        inStock: true,
        featured: isFeatured(model, true),
        position: pos++,
      },
    });
  }
  pos = 0;
  for (const kit of kits) {
    await db.product.create({
      data: {
        categoryId: kitCat.id,
        model: kit.model,
        contents: kit.contents,
        autonomy: kit.autonomy,
        isSample: true,
        costPrice: 0,
        position: pos++,
      },
    });
  }
  console.log("Catalogue de départ créé.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
