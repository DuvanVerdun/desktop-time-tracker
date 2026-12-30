/** The logo: clock hands at ten past ten that form a V, inside a trace that fades. */
export function Logo() {
  return (
    <span className="logo" role="img" aria-label="Vestige">
      <svg viewBox="6 6 36 36" fill="none" strokeLinecap="round" strokeWidth="4" aria-hidden="true">
        <g stroke="var(--accent)">
          <path d="M33 11.4A15.5 15.5 0 0 1 39.5 24" />
          <path d="M38.3 30A15.5 15.5 0 0 1 30 38.300" opacity=".7" />
          <path d="M24 39.5A15.5 15.5 0 0 1 13 35" opacity=".45" />
          <path d="M9.7 30A15.5 15.5 0 0 1 9.7 18" opacity=".25" />
        </g>
        <path d="M17 17l7 13 7-13" stroke="currentColor" strokeLinejoin="round" />
      </svg>
      vestige
    </span>
  );
}
