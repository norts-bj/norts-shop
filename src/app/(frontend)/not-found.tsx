import Link from "next/link";

export default function NotFound() {
  return (
    <div className="section">
      <h1>Page introuvable</h1>
      <p>
        Cette page n&apos;existe pas ou plus. <Link href="/">Retour au catalogue</Link>
      </p>
    </div>
  );
}
