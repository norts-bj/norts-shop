"use client";

import { useRef, useState } from "react";
import { formatPrice, productLabel } from "@/lib/format";
import type { ProductView } from "@/lib/types";
import { KitArt, PhoneArt } from "./illustrations";
import { useShop } from "./shop-provider";

function Gallery({ p }: { p: ProductView }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  if (!p.photos.length) return p.kind === "KIT" ? <KitArt /> : <PhoneArt brand={p.brand} model={p.model} />;

  const go = (dir: number) => ref.current?.scrollBy({ left: ref.current.clientWidth * dir, behavior: "smooth" });
  return (
    <>
      <div
        className="gal"
        ref={ref}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {p.photos.map((src, i) => (
          <img key={src} src={src} alt={`${productLabel(p)}, photo ${i + 1}`} loading="lazy" />
        ))}
      </div>
      {p.photos.length > 1 && (
        <>
          <button className="nav p" type="button" aria-label="Photo précédente" onClick={() => go(-1)}>
            ‹
          </button>
          <button className="nav n" type="button" aria-label="Photo suivante" onClick={() => go(1)}>
            ›
          </button>
          <span className="count">
            {index + 1}/{p.photos.length}
          </span>
        </>
      )}
    </>
  );
}

export function ProductCard({ p }: { p: ProductView }) {
  const { addToCart } = useShop();
  const buyable = p.inStock && p.price > 0;

  return (
    <article className={p.inStock ? "card" : "card out"}>
      <div className="pic">
        <Gallery p={p} />
      </div>
      {!p.inStock && <span className="stamp">ÉPUISÉ</span>}
      <h3>{p.model}</h3>
      {p.kind === "KIT" ? (
        <>
          {p.isSample && p.price === 0 && (
            <div className="meta">
              <span className="ex">Exemple</span>
            </div>
          )}
          {p.contents.length > 0 && (
            <ul className="kit-list">
              {p.contents.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          )}
          {p.autonomy && (
            <div className="meta">
              <b>Autonomie :</b> {p.autonomy}
            </div>
          )}
        </>
      ) : (
        <div className="meta">
          {p.brand && <>{p.brand} · </>}
          {p.storage || "Stockage à préciser"} {p.wifiOnly && <span className="tag">Wi-Fi only</span>}
        </div>
      )}
      {p.note && <div className="warn">{p.note}</div>}
      <div className="price">{p.price > 0 ? formatPrice(p.price) : "Prix à venir"}</div>
      {p.price > 0 && <div className="free">Livraison gratuite*</div>}
      <button className="add" type="button" disabled={!buyable} onClick={() => addToCart(p.id)}>
        {!p.inStock ? "Indisponible" : p.price > 0 ? "Ajouter" : "Bientôt"}
      </button>
    </article>
  );
}
