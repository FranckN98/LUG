/**
 * White "universe" behind the login and invitation cards: soft red, yellow
 * and red glows drifting slowly, plus a faint star field. Decorative only.
 * The motion stops for visitors who ask for reduced motion (see globals.css).
 */
export function AuthBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden bg-white">
      {/* Faint star field */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 18%, rgba(26,26,26,0.35) 0 1px, transparent 1.5px),' +
            'radial-gradient(circle at 78% 12%, rgba(26,26,26,0.3) 0 1px, transparent 1.5px),' +
            'radial-gradient(circle at 64% 82%, rgba(26,26,26,0.3) 0 1px, transparent 1.5px),' +
            'radial-gradient(circle at 26% 72%, rgba(26,26,26,0.25) 0 1px, transparent 1.5px),' +
            'radial-gradient(circle at 90% 56%, rgba(26,26,26,0.3) 0 1px, transparent 1.5px)',
          backgroundSize: '420px 420px, 360px 360px, 300px 300px, 520px 520px, 460px 460px',
        }}
      />

      {/* Glows: red, yellow, red */}
      <div className="admin-glow admin-glow-1 absolute left-[8%] top-[18%] h-[38vmax] w-[38vmax] rounded-full bg-[#c8102e] opacity-[0.28] blur-[90px]" />
      <div className="admin-glow admin-glow-2 absolute left-[38%] top-[44%] h-[30vmax] w-[30vmax] rounded-full bg-[#ffd23f] opacity-[0.45] blur-[90px]" />
      <div className="admin-glow admin-glow-3 absolute right-[4%] top-[6%] h-[34vmax] w-[34vmax] rounded-full bg-[#e0322c] opacity-[0.22] blur-[100px]" />

      {/* Soft white veil so the centre stays bright */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_50%,rgba(255,255,255,0.55),transparent_70%)]" />
    </div>
  );
}

/** The Level Up in Germany logo, cropped to the mark (logo.png has wide margins). */
export function AdminLogo({ width = 260 }: { width?: number }) {
  // In logo.png (500×500) the mark spans roughly x 53–447, y 206–322.
  const markWidth = 394;
  const markHeight = 116;
  const scale = width / markWidth;
  return (
    <div className="relative mx-auto overflow-hidden" style={{ width, height: Math.round(markHeight * scale) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="Level Up in Germany"
        width={Math.round(500 * scale)}
        height={Math.round(500 * scale)}
        className="absolute max-w-none"
        style={{ left: Math.round(-53 * scale), top: Math.round(-206 * scale) }}
      />
    </div>
  );
}
