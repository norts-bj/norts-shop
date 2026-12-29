import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryBySlug, getProducts } from "@/lib/catalog";
import { isAdmin } from "@/lib/session";
import { ProductGrid } from "@/components/product-grid";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(decodeURIComponent(slug));
  if (!category) notFound();
  const admin = await isAdmin();
  const products = await getProducts({ categoryId: category.id }, admin);
  const available = products.filter((p) => p.inStock).length;

  return (
    <>
      <Link href="/" className="crumb">
        ← Toutes les catégories
      </Link>
      <div className={category.coverUrl ? "hero has-pic" : "hero"}>
        <div>
          <h1>{category.name}</h1>
          {category.intro && <p>{category.intro}</p>}
          <p className="fine">
            {available} disponible{available > 1 ? "s" : ""} sur {products.length}
          </p>
        </div>
        {category.coverUrl && (
          <div className="pic">
            <img src={category.coverUrl} alt="" />
          </div>
        )}
      </div>
      <ProductGrid key={category.id} products={products} />
    </>
  );
}
