"use client";

import { useMemo, useState } from "react";
import type { ProductView } from "@/lib/types";
import { ProductCard } from "./product-card";

type Filter = { key: string; label: string; test: (p: ProductView) => boolean };

export function ProductGrid({ products, filters = true }: { products: ProductView[]; filters?: boolean }) {
  const [active, setActive] = useState("all");

  // Les puces de marque viennent des produits présents, pas du code.
  const chips = useMemo<Filter[]>(() => {
    const list: Filter[] = [{ key: "all", label: "Tous", test: () => true }];
    const brands = [...new Set(products.map((p) => p.brand).filter((b): b is string => !!b))].sort();
    if (brands.length > 1) brands.forEach((b) => list.push({ key: `b:${b}`, label: b, test: (p) => p.brand === b }));
    if (products.some((p) => p.wifiOnly) && products.some((p) => !p.wifiOnly && p.kind === "PHONE"))
      list.push({ key: "wifi", label: "Wi-Fi only", test: (p) => p.wifiOnly });
    if (products.some((p) => !p.inStock)) list.push({ key: "dispo", label: "Disponibles", test: (p) => p.inStock });
    return list;
  }, [products]);

  const current = chips.find((c) => c.key === active) ?? chips[0];
  const shown = products.filter(current.test);

  return (
    <>
      {filters && chips.length > 1 && (
        <div className="chips" role="group" aria-label="Filtrer">
          {chips.map((c) => (
            <button key={c.key} type="button" aria-pressed={current.key === c.key} onClick={() => setActive(c.key)}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      <div className="grid">
        {shown.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
        {!shown.length && <p className="empty">Aucun produit ici pour l&apos;instant.</p>}
      </div>
    </>
  );
}
