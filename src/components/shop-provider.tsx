"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CartIndexItem, CategoryView, ProductView, Settings } from "@/lib/types";

// État partagé côté navigateur : panier, mode admin, produit sélectionné, messages courts.

type Tab = "add" | "edit" | "cats" | "settings";

type ShopState = {
  admin: boolean;
  settings: Settings;
  categories: CategoryView[];
  brands: string[];
  cartIndex: Map<string, CartIndexItem>;
  cart: Record<string, number>;
  addToCart: (id: string) => void;
  changeQty: (id: string, delta: number) => void;
  selected: ProductView | null;
  select: (p: ProductView | null) => void;
  tab: Tab;
  setTab: (t: Tab) => void;
  toast: (msg: string) => void;
};

const ShopContext = createContext<ShopState | null>(null);
const CART_KEY = "norts-shop-cart";

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop hors du ShopProvider");
  return ctx;
}

export function ShopProvider({
  admin,
  settings,
  categories,
  brands,
  cartIndex,
  children,
}: {
  admin: boolean;
  settings: Settings;
  categories: CategoryView[];
  brands: string[];
  cartIndex: CartIndexItem[];
  children: React.ReactNode;
}) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<ProductView | null>(null);
  const [tab, setTab] = useState<Tab>("add");
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Le panier est gardé dans le navigateur (localStorage).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique au chargement
      if (saved && typeof saved === "object") setCart(saved);
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, loaded]);

  const index = useMemo(() => new Map(cartIndex.map((i) => [i.id, i])), [cartIndex]);

  const toast = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 2000);
  }, []);

  const changeQty = useCallback((id: string, delta: number) => {
    setCart((c) => {
      const q = (c[id] || 0) + delta;
      const next = { ...c };
      if (q > 0) next[id] = q;
      else delete next[id];
      return next;
    });
  }, []);

  const value: ShopState = {
    admin,
    settings,
    categories,
    brands,
    cartIndex: index,
    cart,
    addToCart: (id) => {
      changeQty(id, 1);
      toast("Ajouté au panier");
    },
    changeQty,
    selected,
    select: (p) => {
      setSelected(p);
      setTab(p ? "edit" : "add");
    },
    tab,
    setTab,
    toast,
  };

  return (
    <ShopContext.Provider value={value}>
      <div className={admin ? "app admin" : "app"}>{children}</div>
      <div id="toast" role="status" className={msg ? "show" : ""}>
        {msg}
      </div>
    </ShopContext.Provider>
  );
}
