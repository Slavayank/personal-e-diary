import { type AssetProps, Svg, seg, toK, useUid, vars } from '../lib';
import { ART, ArtLayer, HealthFilter, viewBoxOf } from './base';

const CSS = `
.shop-banner{transform-origin:321px 181px;animation:shop-sway 4s ease-in-out infinite}
@keyframes shop-sway{50%{transform:skewX(1.8deg)}}
.brew-surface{animation:brew-lap 2s ease-in-out infinite alternate}
@keyframes brew-lap{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
.brew-foam{transform-origin:0 0;animation:brew-roll 1.6s ease-in-out infinite}
@keyframes brew-roll{0%,100%{transform:scale(.82,.48)}48%{transform:scale(1.1,1.35)}76%{transform:scale(1,.8)}}
.brew-drop{transform-origin:0 0;transform:translateY(var(--rest-y)) scale(.85);opacity:.85;animation:brew-rise var(--cycle) ease-out infinite;animation-delay:var(--offset)}
@keyframes brew-rise{
  0%{transform:translate(0,2px) scale(.24);opacity:0}
  12%{transform:translate(0,-2px) scale(.65);opacity:1}
  70%{transform:translate(var(--drift),var(--lift)) scale(1.03);opacity:.9}
  89%{opacity:.72}
  100%{transform:translate(var(--drift),calc(var(--lift) - 7px)) scale(1.27);opacity:0}
}
.brew-steam{stroke-dasharray:.55 .45;stroke-dashoffset:.14;opacity:.5;animation:brew-curl 3.5s linear infinite}
@keyframes brew-curl{0%{stroke-dashoffset:.25;opacity:.16}35%{opacity:.65}80%{opacity:.43}100%{stroke-dashoffset:-.75;opacity:.16}}
`;
const goods = [
  ['shelf-crystals', .18], ['garden-crystals', .49], ['violet-flask', .44],
  ['aqua-flask', .64], ['gold-flask', .12], ['small-flask', .27],
  ['rose-flask', .34], ['lilac-flask', .54], ['green-flask', .73],
] as const;

// Centers lie inside the painted rim (x 251–329, y 315–318).
const drops = [
  {x:264, r:3.3, lift:-20, drift:-2, cycle:2.15, delay:-.85, still:-10},
  {x:276, r:4.7, lift:-31, drift:3, cycle:2.55, delay:-1.85, still:-23},
  {x:289, r:3.2, lift:-18, drift:-3, cycle:1.7, delay:-.4, still:-6},
  {x:301, r:4.3, lift:-35, drift:4, cycle:2.8, delay:-1.3, still:-17},
  {x:315, r:3.7, lift:-24, drift:1, cycle:2.25, delay:-1.9, still:-12},
];
export function Workshop({ health = 100, animated = true, ...p }: AssetProps) {
  const k = toK(health), f = useUid('shop-tone'), light = useUid('shop-light'), asset = ART.workshop;
  const rim = useUid('brew-rim'), plume = useUid('brew-plume'), boil = seg(k,.18,.8);
  const stock = (part: typeof goods[number][0], threshold: number) =>
    <g key={part} opacity={seg(k,threshold,threshold+.14)}><ArtLayer asset={asset} layer="goods" part={part}/></g>;
  return <Svg animated={animated} viewBox={viewBoxOf(asset)} css={CSS} {...p}>
    <defs>
      <HealthFilter id={f} k={k}/>
      <clipPath id={rim}><ellipse cx="290" cy="315" rx="37" ry="3.1"/></clipPath>
      <clipPath id={plume}><path d="M253 315Q256 295 258 261Q288 250 318 260L327 315Q292 321 253 315Z"/></clipPath>
      <radialGradient id={light}><stop stopColor="#ffbcff" stopOpacity=".65"/><stop offset="1" stopColor="#d861e8" stopOpacity="0"/></radialGradient>
    </defs>
    <g filter={`url(#${f})`}>
      <ArtLayer asset={asset} layer="structure"/>
      <ArtLayer asset={asset} layer="roof"/>
      <g className={k > .3 ? 'shop-banner' : undefined}><ArtLayer asset={asset} layer="banner"/></g>
      {goods.slice(0,2).map(([p,t]) => stock(p,t))}
      <ArtLayer asset={asset} layer="table"/>
      {goods.slice(2).map(([p,t]) => stock(p,t))}
      <ArtLayer asset={asset} layer="cauldron" part="vessel"/>
      {boil > 0 && <g opacity={boil}>
        <g clipPath={`url(#${rim})`}>
          <ellipse cx="290" cy="315" rx="37" ry="3.1" fill="#cb63d5"/>
          <path className="brew-surface" d="M245 315q10-3 21 0t20 0t20 0t20 0t20 0v4h-101z" fill="#f9b4ef"/>
        </g>
        <g clipPath={`url(#${plume})`}>
          <ellipse cx="290" cy="314" rx="35" ry="11" fill={`url(#${light})`}/>
          <g fill="none" stroke="#fbe6ff" strokeWidth="2.7" strokeLinecap="round">
            <path className="brew-steam" pathLength="1" d="M279 313c-8-8 9-11 4-19s-9-11-2-18"/>
            <path className="brew-steam" pathLength="1" style={{animationDelay:'-1.7s'}} d="M302 313c7-8-8-13-4-22s12-11 7-21"/>
          </g>
          {drops.map(({x,r,lift,drift,cycle,delay,still}) => <g key={x} transform={`translate(${x} 315)`}>
            <g className="brew-drop" style={vars({'--cycle':`${cycle}s`,'--offset':`${delay}s`,'--lift':`${lift}px`,'--drift':`${drift}px`,'--rest-y':`${still}px`})}>
              <circle r={r} fill="#e789e7" stroke="#f9c6ff" strokeWidth=".65"/>
              <circle cx={-r*.28} cy={-r*.34} r={r*.29} fill="#fff2ff"/>
            </g>
            <g className="brew-foam" style={{animationDelay:`${delay}s`}}>
              <path d={`M${-r*1.5} 0q0 ${-r*2.1} ${r*1.5} ${-r*2.1}q${r*1.4} 0 ${r*1.5} ${r*2.1}Z`} fill="#f398e9"/>
              <ellipse cx={-r*.35} cy={-r*1.25} rx={r*.48} ry={r*.26} fill="#ffe1fa"/>
            </g>
          </g>)}
        </g>
      </g>}
    </g>
  </Svg>;
}
