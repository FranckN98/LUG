function Sprig({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 220 130" fill="none" aria-hidden="true">
      <path d="M8 116C62 101 119 66 206 13" stroke="#9b8960" strokeWidth="1.5" strokeLinecap="round" />
      <g stroke="#52634d" strokeWidth="2.2" strokeLinecap="round">
        <path d="m35 104-17-22m27 16L25 90m38 4L42 68m31 15L47 72m43-8L69 43m32 13L78 49m43-18L105 12m34 14L112 20m45-4-10-13m18 10-7-13" />
        <path d="m56 96 5 23m18-35 9 23m16-39 15 18m10-37 18 15m15-31 16 11" />
      </g>
      <circle cx="146" cy="52" r="3" fill="#d5b77b" opacity=".8" />
      <circle cx="78" cy="82" r="2.4" fill="#d5b77b" opacity=".65" />
    </svg>
  );
}

/** Quiet evergreen and warm-glow accents kept inside the homepage hero. */
export function ChristmasHeroEffects() {
  return (
    <div className="christmas-hero-effects" aria-hidden="true">
      <div className="christmas-warm-glow" />
      <Sprig className="christmas-sprig christmas-sprig-left" />
      <Sprig className="christmas-sprig christmas-sprig-right" />
    </div>
  );
}
