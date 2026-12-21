import { createContext, useContext, type ReactNode } from 'react';
import { lerp } from '../lib';

export interface ArtAsset {
  dir: string;
  box: readonly [number, number, number, number];
}

export const ART = {
  wizard: { dir: '/images/world/wizard', box: [5.6, 5.9, 500.1, 500.2] },
  house: { dir: '/images/world/house', box: [7, 4.4, 495, 495.3] },
  workshop: { dir: '/images/world/workshop', box: [5.8, 88.1, 504.6, 317.2] },
  pond: { dir: '/images/world/pond', box: [0, 117.3, 506.8, 270.3] },
  cat: { dir: '/images/world/cat', box: [49.4, 20.7, 391.7, 469.3] },
} satisfies Record<string, ArtAsset>;

export const viewBoxOf = (asset: ArtAsset) => asset.box.join(' ');

export function HealthFilter({ id, k }: { id: string; k: number }) {
  const saturation = lerp(0.12, 1, k);
  const brightness = lerp(0.84, 1, k);
  return <filter id={id} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
    <feColorMatrix type="saturate" values={saturation.toFixed(3)} />
    <feComponentTransfer>
      <feFuncR type="linear" slope={brightness} />
      <feFuncG type="linear" slope={brightness} />
      <feFuncB type="linear" slope={brightness} />
    </feComponentTransfer>
  </filter>;
}

type LayerProps = { asset: ArtAsset; layer: string; part?: string };
export type LayerRenderer = (props: LayerProps, original: ReactNode) => ReactNode;
export const PreviewLayers = createContext<LayerRenderer | null>(null);

/** The whole layer or a named vector group in the same 512-unit coordinate space. */
export function ArtLayer(props: LayerProps) {
  const { asset, layer, part } = props;
  const preview = useContext(PreviewLayers);
  const url = `${asset.dir}/${layer}.svg?v=motion2`;
  const original = part ? <use href={`${url}#${part}`} /> : <image href={url} width={512} height={512} />;
  return preview ? preview(props, original) : original;
}
