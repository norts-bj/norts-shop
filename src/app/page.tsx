import Link from "next/link";
import { getCategories, getProducts } from "@/lib/catalog";
import { isAdmin } from "@/lib/session";
import { ProductGrid } from "@/components/product-grid";
import { KitArt, PhoneArt } from "@/components/illustrations";

export default async function Home() {
  const admin = await isAdmin();
  const [categories, featured] = await Promise.all([getCategories(), getProducts({ featured: true }, admin)]);

  return (
    <>
      <div className="section">
        <div className="head">
          <div>
            <h1>Catalogue</h1>
            <p>Choisissez une catégorie, ajoutez au panier, puis commandez sur WhatsApp.</p>
          </div>
        </div>
        <div className="cats">
          {categories.map((c) => (
            <Link key={c.id} href={`/categorie/${c.slug}`} className="catcard">
              <div className="pic">
                {c.coverUrl ? <img src={c.coverUrl} alt="" /> : c.kind === "KIT" ? <KitArt /> : <PhoneArt />}
              </div>
              <div>
                <h3>{c.name}</h3>
                {c.intro && <p>{c.intro}</p>}
                <small>
                  {c.productCount} produit{c.productCount > 1 ? "s" : ""} →
                </small>
              </div>
            </Link>
          ))}
          {!categories.length && <p className="empty">Aucune catégorie pour l&apos;instant.</p>}
        </div>
      </div>

      {featured.length > 0 && (
        <div className="section">
          <h2>À la une</h2>
          <ProductGrid products={featured} filters={false} />
        </div>
      )}
    </>
  );
}
