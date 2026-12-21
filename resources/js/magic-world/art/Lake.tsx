import { type AssetProps, Svg, seg, toK, useUid, vars } from '../lib';
import { ART, ArtLayer, HealthFilter, viewBoxOf } from './base';

const CSS = `
.pond-lily{animation:pond-lily 6s ease-in-out infinite}
@keyframes pond-lily{50%{transform:translate(3px,-1.4px)}}
.pond-crest{animation:pond-swell var(--period) ease-in-out infinite alternate;animation-delay:var(--phase)}
@keyframes pond-swell{from{transform:translate(-5px,1px);opacity:.48}to{transform:translate(7px,-1.6px);opacity:.97}}
.pond-glint{stroke-dasharray:24 8 12 9 18 29;animation:pond-current var(--period) linear infinite;animation-delay:var(--phase)}
@keyframes pond-current{to{stroke-dashoffset:-100}}
.pond-ring{transform-origin:0 0;transform:scale(.8);opacity:.48;animation:pond-spread 4s ease-out infinite}
@keyframes pond-spread{0%{transform:scale(.22);opacity:0}18%{opacity:.83}85%{opacity:.35}100%{transform:scale(1.52);opacity:0}}
`;
// Follow the original faceted shoreline, including the inlet behind the front boulder.
const basin = 'm333.6 204.3-49.28 1.28-0.704 0.576-59.33 8.96-59.84 1.728-50.88 13.7-9.792 5.888-3.584 12.35-37.38 53.38 1.28 25.73 35.39 17.66 94.59 28.67 89.98-16.38 24.83 2.304 36.16 8.64 11.14-15.1 4.672-62.91 128.1-0.96 6.4-18.56-16.64-18.05-6.272-4.544-45.44-16.9-10.3-2.368-46.46-17.41-36.67-7.68z';

// Short crest bands follow the perspective of the surface, with staggered currents.
const crests = [
  [174,234,45], [245,227,61], [341,239,52], [410,258,43],
  [126,258,47], [199,254,70], [288,264,57], [370,280,43],
  [93,287,42], [164,284,68], [249,283,68], [312,297,46],
  [149,307,51], [213,310,66], [277,325,53], [168,342,53], [232,339,47],
] as const;
const wave = 'M0 1q7-3.5 15-1t14 0q8-3 16-1t15 0';

export function Lake({ health = 100, animated = true, ...p }: AssetProps) {
  const k = toK(health), water = seg(k,.05,.65), f = useUid('pond-tone'), clip = useUid('pond-water'), asset = ART.pond;
  const shore = useUid('pond-shore');
  const scale = .18 + .82 * water;
  const shrink = `translate(257 284) scale(${scale} ${.1 + .9 * water}) translate(-257 -284)`;
  return <Svg animated={animated} viewBox={viewBoxOf(asset)} css={CSS} {...p}>
    <defs>
      <HealthFilter id={f} k={k}/>
      <clipPath id={shore}><path d={basin}/></clipPath>
      <clipPath id={clip}><path d={basin} transform={shrink}/></clipPath>
    </defs>
    <g filter={`url(#${f})`}>
      <ArtLayer asset={asset} layer="ground"/>
      <g opacity={1-water}>
        <path d={basin} fill="#aa8059"/>
        <path d="M75 307l49-54 69-23 100-12-74 26-72 17z" fill="#957353"/>
        <path d="M110 336l72 18 54-7-38 18z M313 243l73 4 60 22-62-14z" fill="#be9a72"/>
        <path d="M134 283l21 15 20-4 18 12m-39-8-9 13 4 12 M256 317l12-15 18 2 19-15m-37 13-8-8 M348 258l17 8 17-5 16 9" fill="none" stroke="#77563d" strokeWidth="2.6" strokeLinejoin="round"/>
      </g>
      {water > 0 && <g clipPath={water < 1 ? `url(#${clip})` : undefined} opacity={Math.min(1, water*4)}>
        <ArtLayer asset={asset} layer="water"/>
        <g clipPath={`url(#${shore})`}><g clipPath={`url(#${clip})`}>
          <g transform={shrink} fill="none" strokeLinecap="round">
            {crests.map(([x,y,width], i) => <g key={x} transform={`translate(${x} ${y}) scale(${width/60} 1)`}
              style={vars({'--period':`${3.4+(i%4)*.65}s`,'--phase':`${-(i%7)*.64}s`})}>
              <g className="pond-crest">
                <path d={wave} transform="translate(1 2)" stroke="#0782bc" strokeWidth="1.9" opacity=".53"/>
                <path className="pond-glint" d={wave} pathLength="100" stroke="#d1faff" strokeWidth="2.6"/>
              </g>
            </g>)}
            {[[139,327],[379,280],[236,289]].map(([x,y],i) =>
              <g key={x} transform={`translate(${x} ${y})`}>
                <ellipse className="pond-ring" rx={i===2 ? 18 : 25} ry={i===2 ? 4 : 5.3}
                  style={{animationDelay:`${-1.3*i}s`}} stroke="#c2f5ff" strokeWidth="1.6"/>
              </g>)}
          </g>
        </g></g>
      </g>}
      <ArtLayer asset={asset} layer="rocks"/>
      <ArtLayer asset={asset} layer="grass"/>
      <g opacity={seg(k,.36,.65)} transform={`translate(257 284) scale(${.65+.35*water}) translate(-257 -284)`}>
        <g className="pond-lily"><ArtLayer asset={asset} layer="lily"/></g>
      </g>
    </g>
  </Svg>;
}
