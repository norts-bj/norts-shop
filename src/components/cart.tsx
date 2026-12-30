"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createOrder } from "@/app/(frontend)/actions";
import { formatPrice, joinCities, OTHER_CITY } from "@/lib/format";
import { useShop } from "./shop-provider";

// Panier : colonne à gauche sur ordinateur, volet + barre fixe en bas sur téléphone.
// « Commander » enregistre la commande (numéro NS-…), puis propose d'ouvrir WhatsApp.
export function Cart() {
  const { cart, cartIndex, changeQty, settings } = useShop();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [city, setCity] = useState("");
  const [otherCity, setOtherCity] = useState("");
  const [order, setOrder] = useState<{ number: string; message: string; link: string } | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ item: cartIndex.get(id), id, qty }))
    .filter((l) => l.item && l.qty > 0) as { item: NonNullable<ReturnType<typeof cartIndex.get>>; id: string; qty: number }[];
  const buyable = lines.filter((l) => l.item.inStock && l.item.price > 0);
  const total = buyable.reduce((s, l) => s + l.item.price * l.qty, 0);
  const count = buyable.reduce((s, l) => s + l.qty, 0);
  const cities = settings.freeDeliveryCities;

  function onOrder() {
    setError("");
    if (!city) {
      setError("Choisissez la ville de livraison.");
      return;
    }
    start(async () => {
      const r = await createOrder(
        buyable.map((l) => ({ id: l.id, qty: l.qty })),
        city,
        otherCity,
      );
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setOrder({ number: r.orderNumber, message: r.message, link: r.waLink });
      dialog.current?.showModal();
    });
  }

  return (
    <>
      <aside id="cart" className={open ? "open" : ""} aria-label="Panier">
        <button className="closeCart" type="button" onClick={() => setOpen(false)}>
          Fermer ✕
        </button>
        <h2>
          Panier <span>{formatPrice(total)}</span>
        </h2>
        <div className="lines">
          {lines.length ? (
            lines.map(({ id, item, qty }) => {
              const ok = item.inStock && item.price > 0;
              return (
                <div key={id} className={ok ? "line" : "line na"}>
                  <b>{item.label}</b>
                  <div className="qty">
                    <button type="button" aria-label="Retirer un" onClick={() => changeQty(id, -1)}>
                      −
                    </button>
                    <output>{qty}</output>
                    <button type="button" aria-label="Ajouter un" disabled={!ok} onClick={() => changeQty(id, 1)}>
                      +
                    </button>
                  </div>
                  <small>{ok ? `${formatPrice(item.price)} l'unité` : "Non disponible, retiré du total"}</small>
                </div>
              );
            })
          ) : (
            <p className="empty">Votre panier est vide. Touchez « Ajouter » sur un produit.</p>
          )}
        </div>
        {buyable.length > 0 && (
          <div className="delivery">
            <label>
              Ville de livraison
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">Choisir…</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c} (gratuite)
                  </option>
                ))}
                <option value={OTHER_CITY}>Autre ville</option>
              </select>
            </label>
            {city === OTHER_CITY && (
              <label>
                Votre ville
                <input value={otherCity} onChange={(e) => setOtherCity(e.target.value)} placeholder="ex : Abomey" maxLength={60} />
                <small>Frais de livraison à confirmer sur WhatsApp.</small>
              </label>
            )}
          </div>
        )}
        {error && <p className="alert">{error}</p>}
        <button className="wa" type="button" disabled={!buyable.length || pending} onClick={onOrder}>
          {pending ? "Enregistrement…" : "Commander sur WhatsApp"}
        </button>
        <p className="fine">
          Livraison gratuite à {joinCities(cities)}. Pas de paiement en ligne : on confirme ensemble la
          disponibilité, la livraison et le paiement sur WhatsApp.
        </p>
      </aside>

      <button id="cartBar" type="button" aria-controls="cart" onClick={() => setOpen(true)}>
        Voir le panier <span>{count + (count > 1 ? " articles" : " article")}</span>
        <em>{formatPrice(total)}</em>
      </button>

      <dialog ref={dialog}>
        <div className="dlg">
          <h2>Commande {order?.number} enregistrée</h2>
          <p className="fine">Envoyez ce message sur WhatsApp pour la confirmer.</p>
          <pre>{order?.message}</pre>
          <div className="row">
            <a className="wa" href={order?.link} target="_blank" rel="noopener noreferrer">
              Ouvrir WhatsApp
            </a>
            <button className="ghost" type="button" onClick={() => dialog.current?.close()}>
              Fermer
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
