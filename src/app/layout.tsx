import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import { Suspense } from "react";
import { getBrands, getCartIndex, getCategories, getSettings } from "@/lib/catalog";
import { isAdmin } from "@/lib/session";
import { ShopProvider } from "@/components/shop-provider";
import { Header } from "@/components/header";
import { Cart } from "@/components/cart";
import { AdminPanel } from "@/components/admin-panel";
import "./globals.css";

const body = Inter({ subsets: ["latin"], variable: "--font-body", weight: ["400", "500", "600"] });
const title = Inter_Tight({ subsets: ["latin"], variable: "--font-title", weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "Norts Shop : téléphones et kits anti-coupure",
  description: "iPhone Wi-Fi only, Google Pixel et kits anti-coupure au Bénin. Commande par WhatsApp.",
};

export const viewport: Viewport = { themeColor: "#0b4f5c" };

async function Shop({ children }: { children: React.ReactNode }) {
  const [admin, settings, categories, brands, cartIndex] = await Promise.all([
    isAdmin(),
    getSettings(),
    getCategories(),
    getBrands(),
    getCartIndex(),
  ]);
  return (
    <ShopProvider admin={admin} settings={settings} categories={categories} brands={brands} cartIndex={cartIndex}>
      <Header />
      <main className="wrap">
        <Cart />
        <section>{children}</section>
      </main>
      <section className="info" aria-label="À savoir avant d'acheter">
        <ul>
          <li>
            <span>1</span>
            <div>
              <b>Sans carte SIM</b>
              Les téléphones marqués « Wi-Fi only » n&apos;acceptent pas de carte SIM et fonctionnent uniquement en
              Wi-Fi : WhatsApp, appels Wi-Fi, Internet via box ou partage de connexion.
            </div>
          </li>
          <li>
            <span>2</span>
            <div>
              <b>Appareils vérifiés</b>
              Chaque téléphone est contrôlé avant la vente : aucun compte iCloud ou Google bloquant.
            </div>
          </li>
          <li>
            <span>3</span>
            <div>
              <b>{settings.warrantyText || "Garantie"}</b>
              <em>Commande et livraison confirmées ensemble sur WhatsApp.</em>
            </div>
          </li>
        </ul>
      </section>
      <footer />
      {admin && <AdminPanel />}
    </ShopProvider>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${body.variable} ${title.variable}`}>
      <body>
        <Suspense fallback={<p className="loading">Chargement du catalogue…</p>}>
          <Shop>{children}</Shop>
        </Suspense>
      </body>
    </html>
  );
}
