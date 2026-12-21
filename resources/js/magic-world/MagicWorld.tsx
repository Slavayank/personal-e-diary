import { t } from "../i18n";
import { useCallback, useState, type SVGProps } from 'react';
import { Wizard } from './art/Wizard';
import { House } from './art/House';
import { Workshop } from './art/Workshop';
import { Lake } from './art/Lake';
import { Cat } from './art/Cat';
import { HealthFilter } from './art/base';
import { clamp, toK, useUid } from './lib';

/** health_ID → объект */
export const ASSET_IDS = { 1: 'wizard', 2: 'house', 3: 'workshop', 4: 'lake', 5: 'cat' } as const;
export type HealthId = keyof typeof ASSET_IDS;            // 1 | 2 | 3 | 4 | 5
export type WorldHealth = Record<(typeof ASSET_IDS)[HealthId], number>;

export const clampHealth = (x: number) => Math.round(clamp(x, 1, 100));

/** Хук: setHealth(health_ID, X) — X в диапазоне 1..100 */
export function useWorldHealth(initial = 100) {
  const [health, setAll] = useState<WorldHealth>({
    wizard: initial, house: initial, workshop: initial, lake: initial, cat: initial,
  });
  const setHealth = useCallback(
    (id: HealthId, x: number) => setAll(prev => ({ ...prev, [ASSET_IDS[id]]: clampHealth(x) })),
    [],
  );
  return { health, setHealth };
}

/**
 * Раскладка снята с макета 1920×1080: координаты и размеры каждого объекта
 * совпадают с рамками групп в макете, поэтому относительные размеры и
 * перекрытия такие же, как в референсе.
 */
export const STAGE = { w: 1920, h: 1080 } as const;

export const LAYOUT = {
  house: { x: 658.9, y: 77.2, w: 577.5, h: 577.8 },
  workshop: { x: 1131.8, y: 294.1, w: 571.6, h: 359.3 },
  lake: { x: 924.1, y: 629.9, w: 855.5, h: 421.6 },
  cat: { x: 773.5, y: 567, w: 230.8, h: 276.6 },
  wizard: { x: 307.9, y: 324.2, w: 498.4, h: 498.6 },
} as const;

const CSS = `
.mw-cloud--a{animation:mw-cloud-a 46s ease-in-out infinite}
@keyframes mw-cloud-a{0%,100%{transform:translate(0,0)}50%{transform:translate(52px,-12px)}}
.mw-cloud--b{animation:mw-cloud-b 38s ease-in-out infinite}
@keyframes mw-cloud-b{0%,100%{transform:translate(0,0)}50%{transform:translate(-38px,9px)}}
@media (prefers-reduced-motion:reduce){.mw-cloud{animation:none!important}}
`;

/**
 * Вся сцена: низкополигональный пейзаж и пять объектов на нём.
 * Каждый объект — отдельный SVG-файл, здоровье обесцвечивает его фильтром.
 */
export function MagicWorld({ health, animated = true, ...rest }:
  { health: WorldHealth; animated?: boolean } & Omit<SVGProps<SVGSVGElement>, 'children'>) {
  const bg = useUid('mw-bg');
  const sky = useUid('mw-sky');
  const avg = (health.wizard + health.house + health.workshop + health.lake + health.cat) / 5;
  const k = toK(avg);

  return (
    <svg
      viewBox={`0 0 ${STAGE.w} ${STAGE.h}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={t("Wizard’s world")}
      {...rest}
    >
      <defs>
        <HealthFilter id={bg} k={k} />
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9e4f9" />
          <stop offset=".55" stopColor="#e2f1fc" />
          <stop offset="1" stopColor="#f2fafe" />
        </linearGradient>
        <style>{CSS}</style>
      </defs>

      <rect width={STAGE.w} height={STAGE.h} fill={`url(#${sky})`} filter={`url(#${bg})`} />

      {/* облака плывут в прозрачном небе над островом */}
      <g className={animated ? 'mw-cloud mw-cloud--a' : undefined} filter={`url(#${bg})`}>
        <image href="/images/world/cloud2.png" x={155} y={71} width={366} height={143} />
      </g>
      <g className={animated ? 'mw-cloud mw-cloud--b' : undefined} filter={`url(#${bg})`}>
        <image href="/images/world/cloud1.png" x={595} y={33} width={433} height={154} />
      </g>

      {/* остров: фон прозрачный, поэтому небо просвечивает между объектами */}
      <image href="/images/world/background.png" width={STAGE.w} height={STAGE.h} filter={`url(#${bg})`} />

      <House x={LAYOUT.house.x} y={LAYOUT.house.y} width={LAYOUT.house.w} height={LAYOUT.house.h}
        health={health.house} animated={animated} />
      <Workshop x={LAYOUT.workshop.x} y={LAYOUT.workshop.y} width={LAYOUT.workshop.w} height={LAYOUT.workshop.h}
        health={health.workshop} animated={animated} />
      <Lake x={LAYOUT.lake.x} y={LAYOUT.lake.y} width={LAYOUT.lake.w} height={LAYOUT.lake.h}
        health={health.lake} animated={animated} />
      <Cat x={LAYOUT.cat.x} y={LAYOUT.cat.y} width={LAYOUT.cat.w} height={LAYOUT.cat.h}
        health={health.cat} animated={animated} />
      <Wizard x={LAYOUT.wizard.x} y={LAYOUT.wizard.y} width={LAYOUT.wizard.w} height={LAYOUT.wizard.h}
        health={health.wizard} animated={animated} />
    </svg>
  );
}
