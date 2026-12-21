import { type AssetProps, Svg, Spark, seg, toK, useUid, vars } from '../lib';
import { ART, ArtLayer, HealthFilter, viewBoxOf } from './base';

const CSS = `
.cat-tail-sway{transform-origin:303px 451px;animation:cat-tail-sway 2.6s ease-in-out infinite}
@keyframes cat-tail-sway{0%,100%{transform:rotate(0)}25%{transform:rotate(var(--swing))}75%{transform:rotate(calc(-1 * var(--swing)))}}
.cat-step{animation:cat-step 2s ease-in-out infinite;transform-origin:var(--paw-x) 442px}
.cat-step-right{animation-delay:-1s}
@keyframes cat-step{0%,50%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(var(--lift)) rotate(-3deg)}}
.cat-nod{transform-origin:202px 232px;animation:cat-nod 4s ease-in-out infinite}
@keyframes cat-nod{50%{transform:rotate(1.8deg)}}
`;

export function Cat({ health = 100, animated = true, ...p }: AssetProps) {
  const k = toK(health), energy = seg(k, .40, .85), f = useUid('cat-tone'), asset = ART.cat;
  const paw = (part: 'left' | 'right') => <g className={energy > 0 ? `cat-step cat-step-${part}` : undefined}
    style={vars({'--paw-x': part === 'left' ? '146px' : '206px', '--lift': `${-8 * energy}px`})}>
    <ArtLayer asset={asset} layer="paws" part={part}/>
  </g>;
  return <Svg animated={animated} viewBox={viewBoxOf(asset)} css={CSS} overflow="visible" {...p}>
    <defs><HealthFilter id={f} k={k}/></defs>
    <g filter={`url(#${f})`}>
      <ArtLayer asset={asset} layer="grass"/>
      <g transform={`translate(303 451) scale(1 ${.68 + .32 * k}) rotate(${23 * (1-k)}) translate(-303 -451)`}>
        <g className={energy > 0 ? 'cat-tail-sway' : undefined} style={vars({'--swing': `${7 * energy}deg`})}><ArtLayer asset={asset} layer="tail"/></g>
      </g>
      <ArtLayer asset={asset} layer="paws" part="rear"/>
      <ArtLayer asset={asset} layer="body"/>
      {paw('left')}{paw('right')}
      <ArtLayer asset={asset} layer="collar" part="band"/>
      <g opacity={seg(k,.08,.3)}><ArtLayer asset={asset} layer="collar" part="charm"/></g>
      <g transform={`translate(0 ${5 * (1-k)}) rotate(${5 * (1-k)} 202 232)`}>
        <g className={energy > 0 ? 'cat-nod' : undefined}><ArtLayer asset={asset} layer="head"/></g>
      </g>
      <Spark x={105} y={140} r={5} show={seg(k,.7,1)}/>
    </g>
  </Svg>;
}
