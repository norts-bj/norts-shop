"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteProduct } from "@/app/actions";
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
          <button className="nav p" type="button" aria-label="Photo précédente" onClick={(e) => (e.stopPropagation(), go(-1))}>
            ‹
          </button>
          <button className="nav n" type="button" aria-label="Photo suivante" onClick={(e) => (e.stopPropagation(), go(1))}>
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
  const { admin, selected, select, addToCart, toast } = useShop();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const buyable = p.inStock && p.price > 0;
  const isSel = selected?.id === p.id;

  function onDelete(e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm) {
      setConfirm(true);
      toast("Touchez encore pour supprimer");
      setTimeout(() => setConfirm(false), 2500);
      return;
    }
    start(async () => {
      const r = await deleteProduct(p.id);
      toast(r.message);
      if (r.ok && isSel) select(null);
      router.refresh();
    });
  }

  const classes = ["card", p.inStock ? "" : "out", isSel ? "sel" : "", pending ? "busy" : ""].join(" ");
  return (
    <article className={classes} onClick={admin ? () => select(p) : undefined}>
      {admin && (
        <button
          className="del"
          type="button"
          onClick={onDelete}
          aria-label={confirm ? "Toucher encore pour supprimer" : `Supprimer ${productLabel(p)}`}
        >
          {confirm ? "?" : "×"}
        </button>
      )}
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
      {admin && p.costPrice !== undefined && (
        <div className="meta">
          Fournisseur {formatPrice(p.costPrice)} + marge {formatPrice(p.margin ?? 0)}
          {p.featured && <span className="tag">À la une</span>}
        </div>
      )}
      <button
        className="add"
        type="button"
        disabled={!buyable}
        onClick={(e) => {
          e.stopPropagation();
          addToCart(p.id);
        }}
      >
        {!p.inStock ? "Indisponible" : p.price > 0 ? "Ajouter" : "Bientôt"}
      </button>
    </article>
  );
}
