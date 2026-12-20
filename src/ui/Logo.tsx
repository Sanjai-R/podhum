interface LogoProps {
  size?: number;
  className?: string;
}

/** The mark: a pause, "enough for now", on the accent tile. Same geometry as scripts/generate-icons.mjs. */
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
      <rect width="24" height="24" rx="7" fill="#48775b" />
      <rect x="7.5" y="6.75" width="3" height="10.5" rx="1.5" fill="#f3f3ed" />
      <rect x="13.5" y="6.75" width="3" height="10.5" rx="1.5" fill="#f3f3ed" />
    </svg>
  );
}
