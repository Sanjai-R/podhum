import { useEffect, useState } from 'react';
import { getSiteIcon, saveSiteIcon } from '../shared/siteIcons';
import { GlobeIcon } from './icons';

interface SiteIconProps {
  host: string;
  /** The exact page address when known (the current tab), tried before guessing from the host. */
  pageUrl?: string;
  size?: number;
  muted?: boolean;
}

/**
 * The site's favicon from the browser's own icon cache ("favicon" permission, no network), or the
 * copy saved the last time that cache had one. Shows a globe when neither exists.
 */
export function SiteIcon({ host, pageUrl, size = 24, muted = false }: SiteIconProps) {
  const [src, setSrc] = useState<string | null | undefined>(() =>
    pageUrl ? undefined : cache.get(host),
  );

  useEffect(() => {
    let cancelled = false;
    void resolveIcon(host, pageUrl).then((found) => {
      if (!cancelled) setSrc(found);
    });
    return () => {
      cancelled = true;
    };
  }, [host, pageUrl]);

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center overflow-hidden rounded-md ${muted ? 'opacity-50 grayscale' : ''}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} width={size} height={size} alt="" />
      ) : src === null ? (
        <GlobeIcon className="text-ink-3" width={size * 0.75} height={size * 0.75} />
      ) : null}
    </span>
  );
}

/** Pixel size icons are read and saved at: the largest one shown (32px) on a 2x screen. */
const ICON_SIZE = 64;

const cache = new Map<string, string | null>();
let references: Promise<References> | null = null;

interface References {
  /** What the browser returns when it has no icon for a page. */
  fallback: string | null;
  /**
   * Podhum's own icons, current and retired, which the browser can wrongly hold for an address
   * that was blocked.
   */
  own: Shape[];
}

function faviconUrl(pageUrl: string): string {
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', pageUrl);
  url.searchParams.set('size', String(ICON_SIZE));
  return url.toString();
}

/**
 * The browser's icon cache answers only exact page addresses (https://www.linkedin.com/feed/,
 * not linkedin.com) and returns a default globe instead of an error. So try the current tab, then
 * the site's home page, skipping the default image and Podhum's own icon. Older versions gave the
 * block page Podhum's icon, and the browser saved it under each blocked address.
 */
async function resolveIcon(host: string, pageUrl: string | undefined): Promise<string | null> {
  const cached = pageUrl ? undefined : cache.get(host);
  if (cached !== undefined) return cached;

  references ??= loadReferences();
  const { fallback, own } = await references;
  const bare = host.replace(/^www\./, '');
  const candidates = [pageUrl, `https://${host}/`, `https://www.${bare}/`, `https://${bare}/`];

  let found: string | null = null;
  for (const page of new Set(candidates.filter((c): c is string => Boolean(c)))) {
    const icon = await draw(faviconUrl(page));
    if (!icon || icon.print === fallback || own.some((shape) => sameShape(icon.shape, shape)))
      continue;
    found = icon.dataUrl;
    break;
  }
  if (found) void saveSiteIcon(host, found);
  else found = (await getSiteIcon(host).catch(() => undefined)) ?? null;

  cache.set(host, found);
  return found;
}

async function loadReferences(): Promise<References> {
  const [fallback, own] = await Promise.all([
    draw(faviconUrl('https://favicon-default.invalid/')),
    draw(chrome.runtime.getURL('/icons/icon-32.png')),
  ]);
  const shapes = [own?.shape, retiredRingShape()].filter((s): s is Shape => Boolean(s));
  return { fallback: fallback?.print ?? null, own: shapes };
}

/**
 * The icon before the pause mark: a white ring and dot on a coloured tile. Older versions put it
 * on the block page, so browsers may still hold it for addresses blocked back then.
 */
function retiredRingShape(): Shape | null {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.scale(16 / 24, 16 / 24);
  context.fillStyle = '#48775b';
  context.beginPath();
  context.roundRect(0, 0, 24, 24, 7);
  context.fill();
  context.strokeStyle = '#ffffff';
  context.lineWidth = 1.9;
  context.beginPath();
  context.arc(12, 12, 5.6, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(12, 12, 1.9, 0, Math.PI * 2);
  context.fill();
  return shapeOf(context.getImageData(0, 0, 16, 16).data);
}

/** Each pixel of a 16px copy: 0 transparent, 1 coloured, 2 near-white. */
type Shape = number[];

interface Drawn {
  dataUrl: string;
  /** Exact pixels, to spot the browser's default image. */
  print: string;
  /** Outline and white marks, to spot Podhum's icon in any of its past colours. */
  shape: Shape;
}

/** Loads an icon and reads its pixels, or null if it fails to load (as in the dev preview). */
function draw(src: string): Promise<Drawn | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const full = document.createElement('canvas');
      full.width = full.height = ICON_SIZE;
      const small = document.createElement('canvas');
      small.width = small.height = 16;
      const fullContext = full.getContext('2d');
      const smallContext = small.getContext('2d', { willReadFrequently: true });
      if (!fullContext || !smallContext) return resolve(null);
      fullContext.drawImage(image, 0, 0, ICON_SIZE, ICON_SIZE);
      smallContext.drawImage(image, 0, 0, 16, 16);
      resolve({
        dataUrl: full.toDataURL('image/png'),
        print: small.toDataURL(),
        shape: shapeOf(smallContext.getImageData(0, 0, 16, 16).data),
      });
    };
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function shapeOf(pixels: Uint8ClampedArray): Shape {
  const shape: Shape = [];
  for (let i = 0; i < pixels.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = pixels.subarray(i, i + 4);
    shape.push(a < 128 ? 0 : r > 200 && g > 200 && b > 200 ? 2 : 1);
  }
  return shape;
}

/** True when at least 90% of pixels fall in the same class: same outline, same white marks. */
function sameShape(a: Shape, b: Shape): boolean {
  if (b.length === 0 || a.length !== b.length) return false;
  const same = a.filter((value, i) => value === b[i]).length;
  return same / a.length >= 0.9;
}
