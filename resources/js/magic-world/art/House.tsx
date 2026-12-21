import { type AssetProps, Svg, seg, toK, useUid, vars } from '../lib';
import { ART, ArtLayer, HealthFilter, viewBoxOf } from './base';

const CSS = `
.house-puff {
  transform-origin: 0 0;
  transform: translate(var(--still-x), var(--still-y)) scale(var(--still-size));
  opacity: var(--still-alpha);
  animation: house-puff-rise 5.6s linear infinite;
  animation-delay: var(--phase);
}
@keyframes house-puff-rise {
  0%   { transform: translate(0, 1px) scale(.16); opacity: 0; }
  12%  { transform: translate(1px, -7px) scale(.34); opacity: .82; }
  35%  { transform: translate(9px, -26px) scale(.65); opacity: .77; }
  65%  { transform: translate(26px, -50px) scale(1.04); opacity: .55; }
  85%  { transform: translate(43px, -68px) scale(1.29); opacity: .27; }
  100% { transform: translate(56px, -83px) scale(1.53); opacity: 0; }
}
.house-glass{animation:house-light 4s ease-in-out infinite}
@keyframes house-light{50%{opacity:.42}}
.house-vine{transform-origin:169px 225px;animation:house-vine 5s ease-in-out infinite}
@keyframes house-vine{50%{transform:rotate(.7deg)}}
`;

// The three original facets have different centers and sizes in the source SVG.
// Center each at the chimney mouth before its own rise, growth and fade cycle.
const puffs = [
  { part: 'low', cx: 328.9, cy: 73, normalize: 1.5, x: 1, y: -7, size: .34, alpha: .82, delay: -.65 },
  { part: 'middle', cx: 340, cy: 50, normalize: .66, x: 10, y: -27, size: .68, alpha: .75, delay: -2.05 },
  { part: 'high', cx: 388, cy: 27, normalize: .64, x: 23, y: -45, size: .97, alpha: .58, delay: -3.45 },
  { part: 'middle', cx: 340, cy: 50, normalize: .66, x: 43, y: -68, size: 1.29, alpha: .27, delay: -4.85 },
] as const;

export function House({ health = 100, animated = true, ...p }: AssetProps) {
  const k = toK(health), lit = seg(k,.1,.65), smoke = seg(k,.25,.7);
  const f = useUid('house-tone'), halo = useUid('house-halo'), asset = ART.house;
  return <Svg animated={animated} viewBox={viewBoxOf(asset)} css={CSS} overflow="visible" {...p}>
    <defs>
      <HealthFilter id={f} k={k}/>
      <radialGradient id={halo}><stop stopColor="#fff2a4" stopOpacity=".55"/><stop offset="1" stopColor="#ffd57e" stopOpacity="0"/></radialGradient>
    </defs>
    <g filter={`url(#${f})`}>
      {smoke > 0 && <g opacity={smoke} transform="translate(329 82)">
        {puffs.map(({part, cx, cy, normalize, x, y, size, alpha, delay}) =>
          <g key={delay} className="house-puff" style={vars({
            '--phase': `${delay}s`, '--still-x': `${x}px`, '--still-y': `${y}px`,
            '--still-size': size, '--still-alpha': alpha,
          })}>
            <g transform={`scale(${normalize}) translate(${-cx} ${-cy})`}>
              <ArtLayer asset={asset} layer="smoke" part={part}/>
            </g>
          </g>
        )}
      </g>}
      <ArtLayer asset={asset} layer="chimney"/>
      <ArtLayer asset={asset} layer="right-wing"/>
      <ArtLayer asset={asset} layer="walls"/>
      <ArtLayer asset={asset} layer="door"/>
      <ArtLayer asset={asset} layer="greenery" part="garden"/>
      <ArtLayer asset={asset} layer="roof"/>
      <ArtLayer asset={asset} layer="windows" part="frames"/>
      <g opacity={1-lit}><ArtLayer asset={asset} layer="windows" part="unlit"/></g>
      <g opacity={lit}><g className="house-glass">
        {[[230,201,27],[398,242,18],[393,344,24],[232,345,22],[95,342,19],[317,322,17]].map(([x,y,r]) =>
          <circle key={x} cx={x} cy={y} r={r} fill={`url(#${halo})`}/>)}
      </g></g>
      <g className={k > .3 ? 'house-vine' : undefined}><ArtLayer asset={asset} layer="greenery" part="vine"/></g>
    </g>
  </Svg>;
}
