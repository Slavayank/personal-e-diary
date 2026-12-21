import { useId, type CSSProperties, type ReactNode, type SVGProps } from 'react';

/** health: 1..100 (1 — руина, 100 — идеал) */
export type AssetProps = { health?: number; animated?: boolean } & Omit<SVGProps<SVGSVGElement>, 'children'>;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** health 1..100 -> k 0..1 */
export const toK = (h: number) => clamp((Math.round(h) - 1) / 99);
/** 0 пока k<a, 1 когда k>b, между — плавно */
export const seg = (k: number, a: number, b: number) => clamp((k - a) / (b - a));

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const mix = (a: string, b: string, t: number) => {
  const A = rgb(a), B = rgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
};
/** Фабрика «тона»: чем ниже k, тем серее и темнее цвет */
export const makeTone = (k: number) => (hex: string) => {
  const [r, g, b] = rgb(hex);
  const l = 0.3 * r + 0.59 * g + 0.11 * b;
  const sat = lerp(0.12, 1, k), dim = lerp(0.8, 1, k);
  const f = (v: number) => Math.round(lerp(l, v, sat) * dim);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};

/** Уникальные id для gradient/clipPath (несколько копий на странице) */
export const useUid = (p: string) => p + useId().replace(/[^a-zA-Z0-9]/g, '');

/** CSS-transform с плавным переходом; origin задаётся в локальных координатах SVG */
export const T = (transform: string, ox = 0, oy = 0): CSSProperties => ({
  transform,
  transformOrigin: `${ox}px ${oy}px`,
  transformBox: 'view-box',
  transition: 'transform .8s ease, opacity .8s ease',
});
export const vars = (o: Record<string, string | number>) => o as CSSProperties;

const BASE_CSS = `
.mw-off *{animation:none!important}
@media (prefers-reduced-motion:reduce){.mw *{animation:none!important}}
.mw-tw{transform-box:fill-box;transform-origin:center;animation:mw-tw 2s ease-in-out infinite}
@keyframes mw-tw{0%,100%{opacity:0;transform:scale(.2) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}
`;

export function Svg({
  viewBox, css = '', animated = true, className, children, ...rest
}: Omit<AssetProps, 'health'> & { viewBox: string; css?: string; children: ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox={viewBox}
      className={`mw ${animated ? '' : 'mw-off'} ${className ?? ''}`.trim()} {...rest}>
      <style>{BASE_CSS + css}</style>
      {children}
    </svg>
  );
}

/** Мерцающая 4-лучевая блёстка */
export function Spark({ x, y, r, fill = '#fff', delay = 0, show = 1 }:
  { x: number; y: number; r: number; fill?: string; delay?: number; show?: number }) {
  if (show < 0.05) return null;
  const R = r * show, q = R * 0.25;
  return (
    <polygon className="mw-tw" fill={fill} style={{ animationDelay: `${delay}s` }}
      points={`${x},${y - R} ${x + q},${y - q} ${x + R},${y} ${x + q},${y + q} ${x},${y + R} ${x - q},${y + q} ${x - R},${y} ${x - q},${y - q}`} />
  );
}
