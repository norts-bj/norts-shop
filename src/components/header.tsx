"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShop } from "./shop-provider";
import { NortsLogo } from "./norts-logo";

export function Header() {
  const { settings, categories } = useShop();
  const pathname = usePathname();

  return (
    <header>
      <div className="bar">
        <Link href="/" className="logo" aria-label={settings.shopName}>
          <NortsLogo className="mark" />
          <b className="shop">SHOP</b>
          <small>Téléphones et kits anti-coupure</small>
        </Link>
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
    </header>
  );
}
