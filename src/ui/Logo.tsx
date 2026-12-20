interface LogoProps {
  size?: number;
  className?: string;
}

/** The mark: a focus ring with a centre point, on the accent tile. */
export function Logo({ size = 24, className }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="intent-logo-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b8cff" />
          <stop offset="1" stopColor="#5b5cf0" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="7" fill="url(#intent-logo-fill)" />
      <circle cx="12" cy="12" r="5.6" fill="none" stroke="#fff" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="1.9" fill="#fff" />
    </svg>
  );
}
