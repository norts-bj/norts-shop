"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { login, logout } from "@/app/actions";
import { useShop } from "./shop-provider";

export function Header() {
  const { admin, settings, categories, toast, select } = useShop();
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function onAdminClick() {
    if (admin) {
      start(async () => {
        const r = await logout();
        select(null);
        toast(r.message);
        router.refresh();
      });
      return;
    }
    setError("");
    dialog.current?.showModal();
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("pw") as HTMLInputElement;
    const pw = input.value;
    start(async () => {
      const r = await login(pw);
      input.value = "";
      if (r.ok) {
        dialog.current?.close();
        toast(r.message);
        router.refresh();
      } else setError(r.message);
    });
  }

  return (
    <header>
      <div className="bar">
        <Link href="/" className="logo">
          <span>N</span>
          <div>
            {settings.shopName}
            <small>Téléphones et kits anti-coupure</small>
          </div>
        </Link>
        <button className="sw" aria-pressed={admin} onClick={onAdminClick} disabled={pending}>
          {admin ? "Quitter l'admin " : "Mode admin "}
          <i />
        </button>
      </div>
      <nav className="navlinks" aria-label="Catégories">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
          Accueil
        </Link>
        {categories.map((c) => {
          const href = `/categorie/${c.slug}`;
          return (
            <Link key={c.id} href={href} aria-current={pathname === href ? "page" : undefined}>
              {c.name}
            </Link>
          );
        })}
      </nav>

      <dialog ref={dialog}>
        <form className="dlg" onSubmit={onSubmit}>
          <h2>Accès admin</h2>
          <label>
            Mot de passe
            <input name="pw" type="password" autoComplete="current-password" required />
          </label>
          {error && <p className="alert">{error}</p>}
          <div className="row">
            <button className="go" type="submit" disabled={pending}>
              {pending ? "Vérification…" : "Entrer"}
            </button>
            <button className="ghost" type="button" onClick={() => dialog.current?.close()}>
              Annuler
            </button>
          </div>
        </form>
      </dialog>
    </header>
  );
}
