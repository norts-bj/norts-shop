// Logo Norts (même tracé que sur les affiches) : « norts » crème, n en arche verte avec feuilles, pousse dorée.
export function NortsLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-12 -40 512 152" role="img" aria-label="Norts">
      <path
        d="M11 0V100M223 50A39 39 0 1 1 145 50A39 39 0 1 1 223 50M265 0V100M265 50A39 39 0 0 1 304 11H316M332 11H386M359 -32V100M486 11H436A19.5 19.5 0 0 0 436 50H456A19.5 19.5 0 0 1 456 89H406"
        fill="none"
        stroke="var(--logo-cream)"
        strokeWidth="22"
      />
      <path d="M22 72C28 34 44 11 64 11A25 25 0 0 1 89 36V100" fill="none" stroke="var(--logo-leaf)" strokeWidth="22" />
      <path
        d="M83.5 10.6Q99.1 3.7 120 15.1Q113.8 22.6 93.4 23.2ZM95.2 30.1Q108.4 32.4 114.6 49.8Q107.7 53.4 94.7 44.1Z"
        fill="var(--logo-leaf)"
      />
      <path d="M59.4 4Q68.3 -14.2 96.4 -22.1Q95.1 -10.4 77.2 6.6Z" fill="var(--logo-gold)" />
    </svg>
  );
}
