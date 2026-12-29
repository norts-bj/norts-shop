"use client";

import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { useShop } from "./shop-provider";

// Panier : colonne à gauche sur ordinateur, volet + barre fixe en bas sur téléphone.
export function Cart() {
  const { cart, cartIndex, changeQty, settings, admin } = useShop();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");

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

  function buildMessage() {
    return [
      `Bonjour ${settings.shopName}, je souhaite commander :`,
      ...buyable.map(
        (l) =>
          `• ${l.qty} × ${l.item.label}${l.item.wifiOnly ? " (Wi-Fi only)" : ""} : ${formatPrice(l.item.price * l.qty)}`,
      ),
      `Total : ${formatPrice(total)}`,
      "Merci de me confirmer la disponibilité et la livraison.",
    ].join("\n");
  }

  const waLink = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(message)}`;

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
        <button
          className="wa"
          type="button"
          disabled={!buyable.length}
          onClick={() => {
            setMessage(buildMessage());
            dialog.current?.showModal();
          }}
        >
          Commander sur WhatsApp
        </button>
        <p className="fine">
          Pas de paiement en ligne. Le message part sur WhatsApp et on confirme ensemble la disponibilité, la
          livraison et le paiement.
        </p>
      </aside>

      {!admin && (
        <button id="cartBar" type="button" aria-controls="cart" onClick={() => setOpen(true)}>
          Voir le panier <span>{count + (count > 1 ? " articles" : " article")}</span>
          <em>{formatPrice(total)}</em>
        </button>
      )}

      <dialog ref={dialog}>
        <div className="dlg">
          <h2>Votre message WhatsApp</h2>
          {admin && !settings.whatsappNumber && (
            <div className="alert">
              Le numéro WhatsApp de la boutique n&apos;est pas encore réglé (Mode admin, onglet Réglages). En
              attendant, WhatsApp laisse choisir le contact.
            </div>
          )}
          <pre>{message}</pre>
          <div className="row">
            <a className="wa" href={waLink} target="_blank" rel="noopener noreferrer">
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
