import { useId } from "react";

/** The logo: a sun that goes down, and the light it leaves behind. */
export function Logo() {
  const id = useId();
  return (
    <span className="logo" role="img" aria-label="TimeWindow">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <linearGradient id={id} x2=".5" y2="1">
          <stop stopColor="#7f97ff" />
          <stop offset=".3" stopColor="#d3a5f0" />
          <stop offset=".58" stopColor="#ffa488" />
          <stop offset="1" stopColor="#ff5a2e" />
        </linearGradient>
        <rect width="64" height="64" rx="15" fill={`url(#${id})`} />
        <g fill="#fff">
          <path d="M17 35a15 15 0 0 1 30 0z" />
          <rect x="20" y="39.5" width="24" height="4" rx="2" opacity=".8" />
          <rect x="25.5" y="47" width="13" height="4" rx="2" opacity=".5" />
        </g>
      </svg>
      TimeWindow
    </span>
  );
}
