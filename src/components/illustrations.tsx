// Illustrations maison, affichées quand un produit ou une catégorie n'a pas de photo.

function tint(brand: string | null, model: string) {
  if (brand === "Google") return "#6f8f5e";
  if (/air/i.test(model)) return "#f08a24";
  const n = Number(model.match(/iPhone\s*(\d+)/i)?.[1]);
  return ({ 14: "#5b8fd6", 15: "#e86a8a", 16: "#2fa38f", 17: "#f08a24" } as Record<number, string>)[n] ?? "#888f96";
}

export function PhoneArt({ brand = null, model = "" }: { brand?: string | null; model?: string }) {
  return (
    <svg viewBox="0 0 60 110" aria-hidden="true">
      <rect x="2" y="2" width="56" height="106" rx="11" fill={tint(brand, model)} />
      <rect x="6" y="6" width="48" height="98" rx="8" fill="#14171a" />
      <rect x="22" y="10" width="16" height="4" rx="2" fill="#2c3238" />
      <rect x="10" y="22" width="40" height="3" rx="1.5" fill="#2c3238" />
      <rect x="10" y="30" width="28" height="3" rx="1.5" fill="#2c3238" />
    </svg>
  );
}

export function KitArt() {
  return (
    <svg viewBox="0 0 110 80" aria-hidden="true">
      <rect x="8" y="14" width="84" height="56" rx="10" fill="#0b4f5c" />
      <rect x="92" y="32" width="8" height="20" rx="3" fill="#0b4f5c" />
      <rect x="18" y="24" width="48" height="36" rx="5" fill="#ff7a1a" />
      <path d="M45 28 34 44h9l-4 12 12-17h-9l4-11z" fill="#241303" />
      <circle cx="78" cy="32" r="5" fill="#dff0ee" />
      <circle cx="78" cy="52" r="5" fill="#dff0ee" />
    </svg>
  );
}
