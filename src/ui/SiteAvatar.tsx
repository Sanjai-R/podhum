interface SiteAvatarProps {
  host: string;
  size?: 'sm' | 'md' | 'lg';
  muted?: boolean;
}

const SIZES = {
  sm: 'size-8 rounded-[9px] text-[13px]',
  md: 'size-10 rounded-xl text-[15px]',
  lg: 'size-14 rounded-2xl text-xl',
};

/** Letter tile with a hue derived from the host, so each site keeps the same colour. */
export function SiteAvatar({ host, size = 'md', muted = false }: SiteAvatarProps) {
  let hash = 0;
  for (const char of host) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  const letter =
    host
      .replace(/^www\./, '')
      .charAt(0)
      .toUpperCase() || '?';

  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} grid shrink-0 place-items-center font-semibold transition-opacity ${muted ? 'opacity-45' : ''}`}
      style={{
        color: `oklch(0.86 0.09 ${hue})`,
        background: `linear-gradient(145deg, oklch(0.42 0.12 ${hue} / 0.55), oklch(0.3 0.08 ${hue} / 0.55))`,
        boxShadow: `inset 0 0 0 1px oklch(0.7 0.1 ${hue} / 0.22)`,
      }}
    >
      {letter}
    </span>
  );
}
