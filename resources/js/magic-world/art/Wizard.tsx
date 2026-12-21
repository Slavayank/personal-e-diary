import { useContext } from 'react';
import { type AssetProps, Spark, Svg, seg, toK, useUid, vars } from '../lib';
import { ART, ArtLayer, PreviewLayers, HealthFilter, viewBoxOf } from './base';

const CSS = `
.wz-breathe{animation:wz-breathe 4.2s ease-in-out infinite}
@keyframes wz-breathe{50%{transform:translateY(-2px)}}
.wz-wave{transform-origin:352px 242px;animation:wz-wave 2.8s ease-in-out infinite}
@keyframes wz-wave{0%,100%{transform:rotate(0deg)}25%{transform:rotate(var(--wave))}75%{transform:rotate(calc(-1 * var(--wave)))}}
.wz-pulse{transform-origin:91px 98px;animation:wz-pulse 2.6s ease-in-out infinite}
@keyframes wz-pulse{50%{transform:scale(1.12);opacity:.65}}
.wz-rays{transform-origin:91px 98px;animation:wz-spin 18s linear infinite}
@keyframes wz-spin{to{transform:rotate(360deg)}}
`;

export function Wizard({ health = 100, animated = true, ...p }: AssetProps) {
  const k = toK(health), energy = seg(k, .3, 1), lowered = 1 - seg(k, .05, .85);
  const f = useUid('wizard-tone'), glow = useUid('wizard-glow'), asset = ART.wizard;
  const behind = useContext(PreviewLayers) !== null;
  const arm = (
      <g transform={`rotate(${76 * lowered} 352 242)`}>
        <g className={energy > 0 ? 'wz-wave' : undefined} style={vars({'--wave': `${7 * energy}deg`})}><ArtLayer asset={asset} layer="arm"/></g>
      </g>
  );
  return <Svg animated={animated} viewBox={viewBoxOf(asset)} css={CSS} overflow="visible" {...p}>
    <defs>
      <HealthFilter id={f} k={k} />
      <radialGradient id={glow}><stop stopColor="#fff4ff" stopOpacity=".85"/><stop offset=".45" stopColor="#d490ff" stopOpacity=".45"/><stop offset="1" stopColor="#a440f1" stopOpacity="0"/></radialGradient>
    </defs>
    <g filter={`url(#${f})`}><g className={energy > 0 ? 'wz-breathe' : undefined}>
      {behind && arm}
      <ArtLayer asset={asset} layer="body"/>
      {!behind && arm}
      <g transform={`translate(0 ${7 * lowered}) rotate(${4 * lowered} 250 230)`}><ArtLayer asset={asset} layer="head"/></g>
      <g transform={`rotate(${-3 * lowered} 155 497)`}>
        <ArtLayer asset={asset} layer="staff"/>
        <g opacity={k ** 1.5}>
          <circle className="wz-pulse" cx="91" cy="98" r="49" fill={`url(#${glow})`}/>
          <g className="wz-rays">{Array.from({length: 7}, (_, i) => <path key={i} transform={`rotate(${i * 360 / 7} 91 98)`} d="M90 66l1-11 1 11z" fill="#f3d8ff"/>)}</g>
        </g>
        <Spark x={41} y={57} r={8} show={energy}/><Spark x={143} y={84} r={6} show={energy} delay={1.2}/>
      </g>
    </g></g>
  </Svg>;
}
