"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { deleteCategory, saveCategory, saveProduct, saveSettings } from "@/app/actions";
import { formatPrice, MAX_PHOTOS, slugify } from "@/lib/format";
import type { CategoryView, ProductView } from "@/lib/types";
import { useShop } from "./shop-provider";
import { uploadPhoto } from "./upload";

const BASE_BRANDS = ["Apple", "Google", "Samsung"];
const STORAGES = ["64 Go", "128 Go", "256 Go", "512 Go", "1 To"];

// Panneau fixé en bas de l'écran en mode admin.
export function AdminPanel() {
  const { tab, setTab, selected, select, categories } = useShop();
  const pathname = usePathname();
  const slug = pathname.startsWith("/categorie/") ? decodeURIComponent(pathname.split("/")[2] ?? "") : "";
  const currentCategoryId = categories.find((c) => c.slug === slug)?.id;
  const [folded, setFolded] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  // Laisse de la place sous le contenu pour ne pas qu'il soit caché par le panneau.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const ro = new ResizeObserver(() => (document.body.style.paddingBottom = `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.body.style.paddingBottom = "";
    };
  }, []);

  const tabs: [typeof tab, string][] = [
    ["add", "+ Ajouter"],
    ["edit", "Modifier"],
    ["cats", "Catégories"],
    ["settings", "Réglages"],
  ];

  return (
    <div id="adminPanel" ref={panel} className={folded ? "min" : ""} aria-label="Gestion du catalogue">
      <div className="pin">
        <div className="tabs" role="tablist">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              role="tab"
              type="button"
              aria-selected={tab === key}
              disabled={key === "edit" && !selected}
              onClick={() => {
                setFolded(false);
                if (key === "add") select(null);
                else setTab(key);
              }}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="fold"
            aria-expanded={!folded}
            aria-label={folded ? "Agrandir le panneau" : "Réduire le panneau"}
            onClick={() => setFolded((f) => !f)}
          >
            ▾
          </button>
        </div>
        <div className="body">
          {(tab === "add" || tab === "edit") && (
            <ProductForm key={selected?.id ?? "new"} product={tab === "edit" ? selected : null} defaultCategoryId={currentCategoryId} />
          )}
          {tab === "cats" && <CategoriesTab />}
          {tab === "settings" && <SettingsTab />}
        </div>
      </div>
    </div>
  );
}

/* ---------- Photos ---------- */

function PhotoPicker({
  photos,
  setPhotos,
  max,
  folder,
}: {
  photos: string[];
  setPhotos: (p: string[]) => void;
  max: number;
  folder: "produits" | "categories";
}) {
  const { toast } = useShop();
  const [busy, setBusy] = useState(false);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    const room = max - photos.length;
    if (files.length > room) toast(`${max} photo${max > 1 ? "s" : ""} maximum`);
    setBusy(true);
    const added: string[] = [];
    for (const f of files.slice(0, room)) {
      try {
        added.push(await uploadPhoto(f, folder));
      } catch (err) {
        toast(`Envoi impossible : ${(err as Error).message}`);
      }
    }
    setBusy(false);
    if (added.length) {
      setPhotos([...photos, ...added]);
      toast("Photos prêtes, pensez à enregistrer");
    }
  }

  return (
    <div className="photos">
      <span>
        {max > 1 ? `Photos (jusqu'à ${max}, la première est la photo principale)` : "Photo de la catégorie"}
      </span>
      <div className="thumbs">
        {photos.length ? (
          photos.map((src, i) => (
            <button
              key={src}
              type="button"
              className="thumb"
              aria-label={i ? "Mettre en photo principale" : "Photo principale"}
              onClick={() => i > 0 && setPhotos([src, ...photos.filter((x) => x !== src)])}
            >
              <img src={src} alt="" />
              <span
                className="x"
                role="button"
                aria-label="Retirer"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotos(photos.filter((x) => x !== src));
                }}
              >
                ×
              </span>
            </button>
          ))
        ) : (
          <span>Aucune photo : une illustration s&apos;affiche à la place.</span>
        )}
      </div>
      {photos.length < max && (
        <label className="pick">
          {busy ? "Envoi en cours…" : max > 1 ? "+ Ajouter des photos" : "+ Choisir une photo"}
          <input type="file" accept="image/*" multiple={max > 1} onChange={onFiles} disabled={busy} />
        </label>
      )}
    </div>
  );
}

/* ---------- Produit ---------- */

function ProductForm({ product, defaultCategoryId }: { product: ProductView | null; defaultCategoryId?: string }) {
  const { categories, brands, toast, select } = useShop();
  const router = useRouter();
  const [pending, start] = useTransition();

  const [categoryId, setCategoryId] = useState(product?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? "");
  const category = categories.find((c) => c.id === categoryId);
  const isKit = category?.kind === "KIT";

  const brandOptions = [...new Set([...BASE_BRANDS, ...brands])];
  const initialBrand = product?.brand ?? "Apple";
  const [brand, setBrand] = useState(brandOptions.includes(initialBrand) ? initialBrand : "__other");
  const [otherBrand, setOtherBrand] = useState(brandOptions.includes(initialBrand) ? "" : initialBrand);
  const [model, setModel] = useState(product?.model ?? "");
  const [storage, setStorage] = useState(product ? (product.storage ?? "") : "128 Go");
  const [wifiOnly, setWifiOnly] = useState(product?.wifiOnly ?? true);
  const [contents, setContents] = useState((product?.contents ?? []).join("\n"));
  const [autonomy, setAutonomy] = useState(product?.autonomy ?? "");
  const [cost, setCost] = useState(product?.costPrice?.toString() ?? "");
  const [margin, setMargin] = useState(product?.margin?.toString() ?? "0");
  const [inStock, setInStock] = useState(product?.inStock ?? true);
  const [note, setNote] = useState(product?.note ?? "");
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [isSample, setIsSample] = useState(product?.isSample ?? false);
  const [photos, setPhotos] = useState<string[]>(product?.photos ?? []);
  const [saved, setSaved] = useState(false);

  const sale = (Number(cost) || 0) + (Number(margin) || 0);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!model.trim()) {
      toast("Indiquez le nom du produit");
      return;
    }
    start(async () => {
      const r = await saveProduct({
        id: product?.id,
        categoryId,
        brand: brand === "__other" ? otherBrand : brand,
        model,
        storage: storage || null,
        wifiOnly,
        contents: contents.split("\n").map((s) => s.trim()).filter(Boolean),
        autonomy,
        isSample,
        featured,
        costPrice: Number(cost) || 0,
        margin: Number(margin) || 0,
        inStock,
        note,
        photos,
      });
      toast(r.message);
      if (!r.ok) return;
      router.refresh();
      if (product) setSaved(true);
      else select(null);
    });
  }

  if (!categories.length) return <div className="settings">Créez d&apos;abord une catégorie (onglet Catégories).</div>;

  return (
    <form id="form" className={pending ? "busy" : ""} onSubmit={onSubmit} noValidate>
      {product && <p className="fine full">Modification de : {product.model}</p>}
      <label>
        Catégorie
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Nom du produit
        <input value={model} onChange={(e) => setModel(e.target.value)} placeholder={isKit ? "ex : Kit Confort" : "ex : iPhone 14 Pro"} required />
      </label>
      {!isKit && (
        <>
          <label>
            Marque
            <select value={brand} onChange={(e) => setBrand(e.target.value)}>
              {brandOptions.map((b) => (
                <option key={b}>{b}</option>
              ))}
              <option value="__other">Autre…</option>
            </select>
          </label>
          {brand === "__other" && (
            <label>
              Nom de la marque
              <input value={otherBrand} onChange={(e) => setOtherBrand(e.target.value)} placeholder="ex : Xiaomi" />
            </label>
          )}
          <label>
            Stockage
            <select value={storage} onChange={(e) => setStorage(e.target.value)}>
              <option value="">À préciser</option>
              {STORAGES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="chk">
            <input type="checkbox" checked={wifiOnly} onChange={(e) => setWifiOnly(e.target.checked)} /> Badge « Wi-Fi only » (sans carte SIM)
          </label>
        </>
      )}
      {isKit && (
        <>
          <label>
            Contenu du kit (une ligne par élément)
            <textarea rows={3} value={contents} onChange={(e) => setContents(e.target.value)} placeholder="ex : Station d'énergie 200 Wh" />
          </label>
          <label>
            Autonomie
            <input value={autonomy} onChange={(e) => setAutonomy(e.target.value)} placeholder="ex : jusqu'à 6 h pour box + 1 lampe" />
          </label>
        </>
      )}
      <label>
        Prix fournisseur ou d&apos;achat (F)
        <input type="number" inputMode="numeric" min={0} step={500} value={cost} onChange={(e) => setCost(e.target.value)} placeholder="ex : 80000" />
      </label>
      <label>
        Marge (F)
        <input type="number" inputMode="numeric" min={0} step={500} value={margin} onChange={(e) => setMargin(e.target.value)} />
      </label>
      <div className="calc">
        Prix de vente affiché<b>{sale > 0 ? formatPrice(sale) : "Prix à venir"}</b>
      </div>
      <label>
        Disponibilité
        <select value={inStock ? "1" : "0"} onChange={(e) => setInStock(e.target.value === "1")}>
          <option value="1">En stock</option>
          <option value="0">Rupture</option>
        </select>
      </label>
      <label>
        Remarque (optionnel)
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ex : à confirmer" />
      </label>
      <label className="chk">
        <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Mettre à la une sur l&apos;accueil
      </label>
      <label className="chk">
        <input type="checkbox" checked={isSample} onChange={(e) => setIsSample(e.target.checked)} /> Fiche d&apos;exemple (badge « Exemple » tant qu&apos;il n&apos;y a pas de prix)
      </label>
      <PhotoPicker photos={photos} setPhotos={setPhotos} max={MAX_PHOTOS} folder="produits" />
      <div className="full">
        <button className="go" type="submit" disabled={pending}>
          {product ? "Enregistrer les modifications" : "Ajouter au catalogue"}
        </button>
        {product && (
          <button className="ghost" type="button" onClick={() => select(null)}>
            Nouveau produit
          </button>
        )}
        {saved && <span className="ok">Modifications enregistrées</span>}
      </div>
    </form>
  );
}

/* ---------- Catégories ---------- */

function CategoriesTab() {
  const { categories } = useShop();
  const [editing, setEditing] = useState<CategoryView | null>(null);
  return (
    <div className="settings">
      <div className="catlist">
        {categories.map((c) => (
          <div key={c.id} className={editing?.id === c.id ? "catrow sel" : "catrow"}>
            <span>
              <b>{c.name}</b>
              <br />
              <small>
                /categorie/{c.slug} · {c.kind === "KIT" ? "fiche Kit" : "fiche Téléphone"} · {c.productCount} produit
                {c.productCount > 1 ? "s" : ""}
              </small>
            </span>
            <div>
              <button className="ghost" type="button" onClick={() => setEditing(c)}>
                Modifier
              </button>
            </div>
          </div>
        ))}
      </div>
      <CategoryForm key={editing?.id ?? "new"} category={editing} done={() => setEditing(null)} nextPosition={categories.length} />
    </div>
  );
}

function CategoryForm({
  category,
  done,
  nextPosition,
}: {
  category: CategoryView | null;
  done: () => void;
  nextPosition: number;
}) {
  const { toast } = useShop();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [intro, setIntro] = useState(category?.intro ?? "");
  const [kind, setKind] = useState<"PHONE" | "KIT">(category?.kind ?? "PHONE");
  const [position, setPosition] = useState(String(category?.position ?? nextPosition));
  const [cover, setCover] = useState<string[]>(category?.coverUrl ? [category.coverUrl] : []);
  const [confirm, setConfirm] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await saveCategory({
        id: category?.id,
        name,
        slug: slug || slugify(name),
        intro,
        kind,
        position: Number(position) || 0,
        coverUrl: cover[0] ?? null,
      });
      toast(r.message);
      if (r.ok) {
        router.refresh();
        done();
      }
    });
  }

  function onDelete() {
    if (!category) return;
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 3000);
      return;
    }
    start(async () => {
      const r = await deleteCategory(category.id);
      toast(r.message);
      if (r.ok) {
        router.refresh();
        done();
      }
    });
  }

  return (
    <form className={pending ? "settings busy" : "settings"} style={{ gridColumn: "1/-1", padding: 0, margin: 0 }} onSubmit={onSubmit}>
      <p className="fine full">{category ? `Modifier la catégorie « ${category.name} »` : "Nouvelle catégorie"}</p>
      <label>
        Nom
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex : Accessoires" required />
      </label>
      <label>
        Adresse de la page
        <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={slugify(name) || "ex : accessoires"} />
      </label>
      <label>
        Type de fiche produit
        <select value={kind} onChange={(e) => setKind(e.target.value as "PHONE" | "KIT")}>
          <option value="PHONE">Téléphone (marque, stockage, Wi-Fi only)</option>
          <option value="KIT">Kit (contenu, autonomie)</option>
        </select>
      </label>
      <label>
        Ordre d&apos;affichage
        <input type="number" inputMode="numeric" min={0} value={position} onChange={(e) => setPosition(e.target.value)} />
      </label>
      <label style={{ gridColumn: "1/-1" }}>
        Texte de présentation
        <textarea rows={3} value={intro} onChange={(e) => setIntro(e.target.value)} placeholder="Quelques phrases affichées en haut de la page de la catégorie" />
      </label>
      <PhotoPicker photos={cover} setPhotos={setCover} max={1} folder="categories" />
      <div className="full">
        <button className="go" type="submit" disabled={pending}>
          {category ? "Enregistrer la catégorie" : "Ajouter la catégorie"}
        </button>
        {category && (
          <>
            <button className="ghost" type="button" onClick={done}>
              Annuler
            </button>
            <button className="ghost danger" type="button" onClick={onDelete}>
              {confirm ? "Toucher encore pour supprimer" : "Supprimer"}
            </button>
          </>
        )}
      </div>
    </form>
  );
}

/* ---------- Réglages ---------- */

function SettingsTab() {
  const { settings, toast } = useShop();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [shopName, setShopName] = useState(settings.shopName);
  const [warrantyText, setWarrantyText] = useState(settings.warrantyText);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);

  return (
    <form
      className={pending ? "settings busy" : "settings"}
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveSettings({ shopName, warrantyText, whatsappNumber });
          toast(r.message);
          if (r.ok) router.refresh();
        });
      }}
    >
      {!settings.whatsappNumber && (
        <p className="alert full">
          Aucun numéro WhatsApp réglé : les commandes s&apos;ouvrent sans destinataire et le client doit choisir le
          contact.
        </p>
      )}
      <label>
        Numéro WhatsApp de la boutique
        <input
          inputMode="tel"
          value={whatsappNumber}
          onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ""))}
          placeholder="ex : 229XXXXXXXX (indicatif sans +)"
        />
      </label>
      <label>
        Nom de la boutique
        <input value={shopName} onChange={(e) => setShopName(e.target.value)} />
      </label>
      <label>
        Texte de garantie
        <input value={warrantyText} onChange={(e) => setWarrantyText(e.target.value)} placeholder="Garantie 7 jours" />
      </label>
      <div className="full">
        <button className="go" type="submit" disabled={pending}>
          Enregistrer les réglages
        </button>
      </div>
    </form>
  );
}
