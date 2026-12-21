import restingHead from './lab-cat-head.svg?inline';
import { VineLeaves } from './lab-vine';
import { useMemo, type ReactNode } from 'react';
import { ART, PreviewLayers, type LayerRenderer } from './magic-world/art/base';
import { seg, toK, useUid } from './magic-world/lib';
import type { WorldHealth } from './magic-world/MagicWorld';

// A fitted sleeve cap stays on the torso as the forearm pivots around (352, 242).
function Shoulder({ drop }: { drop: number }) {
    return <g opacity={drop}>
        <path fill="#31215f" d="M304 237L324 206 346 198 370 206 386 226 384 256 352 288 311 276Z"/>
        <path fill="#7350bc" d="M311 234L324 206 346 198 370 206 350 215Z"/>
        <path fill="#53369e" d="M350 215L370 206 386 226 371 250 333 243Z"/>
        <path fill="#462b84" d="M311 234L350 215 333 243 311 276Z"/>
    </g>;
}

function Staff({ original, light }: { original: ReactNode; light: number }) {
    const clip = useUid('lab-staff');
    if (light === 1) return original;
    // The original asset includes six detached luminous shards around the crystal.
    return <>
        <clipPath id={clip}><path d="M78 43L140 95 137 130 114 163 137 210 220 510 80 510 78 174 36 119 46 104Z"/></clipPath>
        <g clipPath={`url(#${clip})`}>{original}</g>
        {light > 0 && <g opacity={light}>{original}</g>}
        <g opacity={1-light}>
            <path fill="#413456" d="M79 45L129 96 101 152 48 109Z"/>
            <path fill="#564767" d="M79 45L92 99 48 109Z"/>
            <path fill="#392c49" d="M79 45L129 96 92 99Z"/>
            <path fill="#665676" d="M48 109L92 99 101 152Z"/>
            <path fill="#49375f" d="M92 99L129 96 101 152Z"/>
        </g>
    </>;
}

function Cobweb() {
    // Anchor the silk to the lintel and the inner face of the right post.
    return <g transform="translate(390 198)" fill="none" stroke="#e8e6ef" strokeWidth="2.2" strokeLinecap="round">
        <path d="M-125 0L0 0 0 106M-113 33L0 0 -88 66M-52 90L0 0 -24 101"/>
        {[1, .76, .53, .31].map(scale => <path key={scale} transform={`scale(${scale})`}
            strokeWidth={2 / scale}
            d="M-125 0Q-106 14 -113 33Q-90 41 -88 66Q-62 63 -52 90Q-34 84 -24 101Q-11 96 0 106"/>)}
    </g>;
}

function Garden({ original, count }: { original: ReactNode; count: number }) {
    const clip = useUid('lab-garden');
    // The garden layer also contains the stems and leaves above the flower bed.
    return <>
        <clipPath id={clip}><path d="M0 0H85V362H185V0H512V512H0Z"/></clipPath>
        <g clipPath={`url(#${clip})`}>{original}</g>
        <VineLeaves count={count} behind/>
    </>;
}

function BareShore({ original, growth }: { original: ReactNode; growth: number }) {
    // A second tuft is part of the foreground rock artwork.
    const clip = useUid('lab-shore');
    return <>
        <clipPath id={clip}><path d="M0 0H512V512H0Z M331 288H398L373 337 370 353H342L331 319Z" clipRule="evenodd"/></clipPath>
        <g clipPath={`url(#${clip})`}>{original}</g>
        {growth > 0 && <g opacity={growth}>{original}</g>}
    </>;
}

function Frog() {
    return <g transform="translate(445 291)">
        <ellipse cy="3" rx="38" ry="7" fill="#242331" opacity=".48"/>
        <path fill="#455d35" d="M-19 -24L9 -34 25 -28 32 -15 23 -4 8 1 -20 -4Z"/>
        <path fill="#8eaa4d" d="M-13 -26L7 -38 24 -29 7 -21Z"/>
        <path fill="#637539" d="M-27 -17L-37 -8 -32 1 -14 -2Z"/>
        <path fill="#849743" d="M-24 -27L-5 -31 10 -19 7 -5 -3 1 -20 -2 -28 -14Z"/>
        <path fill="#f5db8c" d="M-26 -21L-15 -15 4 -18 -1 -6 -10 -3 -20 -6Z"/>
        <path fill="#a5bc58" d="M-35 -28L-25 -42 -5 -43 9 -33 6 -23 -13 -18 -32 -22Z"/>
        <path fill="#708136" d="M-35 -28L-13 -24 9 -33 6 -23 -13 -18 -32 -22Z"/>
        {[-25,-5].map(x => <g key={x} transform={`translate(${x} -39)`}>
            <circle r="10" fill="#819642"/><circle r="7" fill="#ffe99c"/>
            <ellipse cx="-2" rx="4.5" ry="5.5" fill="#201d29"/><circle cx="-3" cy="-2" r="1.6" fill="white"/>
        </g>)}
        <path d="M-32 -26Q-21 -20 -7 -26" fill="none" stroke="#302a29" strokeWidth="2"/>
        <path fill="#9db454" d="M16 -19L33 -21 36 -13 22 0 36 3 11 4 8 -3 24 -14Z"/>
        <path fill="#62783d" d="M-25 -18L-21 -14 -24 -2 -17 3 -36 2 -29 -3ZM1 -18L8 -15 4 -2 12 3 -9 4 -2 -3Z"/>
    </g>;
}

function SadFace() {
    // Align the gaze with the nose despite the tilt of the original drawing.
    return <g transform="translate(191 132) rotate(14)">
        {[-1, 1].map(side => <g key={side} transform={`translate(${side * 43} -6)`}>
            <g transform={`scale(${side} 1)`}>
                <path d="M-18 -8Q-4 -5 18 0C19 11 12 19 1 19C-12 19 -19 9 -18 -8Z" fill="#281e36"/>
                <path d="M-16 -6Q-3 -3 16 1C16 11 9 16 1 16C-10 16 -16 9 -16 -6Z" fill="#d6b687"/>
                <path d="M-11 -4Q-1 -1 10 0C12 10 6 15 -1 15C-10 15 -14 7 -11 -4Z" fill="#100f1c"/>
                <path d="M-18 -10Q-5 -5 20 -2L18 2Q-3 -1 -18 -6Z" fill="#21182e"/>
                <path d="M-18 -16Q-12 -13 6 -10" fill="none" stroke="#2a1e36" strokeWidth="4.5" strokeLinecap="round"/>
            </g>
            <circle cx="-5" cy="2" r="3.9" fill="white"/>
            <circle cx="4" cy="9" r="1.7" fill="#f9fbff"/>
        </g>)}
        <path d="M0 7V15M-16 22Q-10 15 0 15T16 22" stroke="#292034" strokeWidth="3.8" strokeLinecap="round" fill="none"/>
    </g>;
}

// Both the scene and the isolated cards use the same preview layers.
function worldLayers(health: WorldHealth): LayerRenderer {
    const leafCount = Math.round(15 * toK(health.house));
    return ({ asset, layer, part }, original) => {
        if (asset === ART.house && layer === 'greenery' && part === 'garden' && leafCount < 15) {
            return <Garden original={original} count={leafCount}/>;
        }
        if (asset === ART.wizard) {
            const k = toK(health.wizard);
            if (layer === 'body' && k < .85) return <><Shoulder drop={1-seg(k,.3,.85)}/>{original}</>;
            if (layer === 'staff') return <Staff original={original} light={seg(k,.05,.4)}/>;
        }
        if (asset === ART.house && part === 'vine') {
            return <VineLeaves count={leafCount}/>;
        }
        if (asset === ART.workshop && health.workshop < 31 && layer === 'banner') {
            const condition = seg(toK(health.workshop), .12,.30);
            return <>{condition < 1 && <g opacity={1-condition}><Cobweb/></g>}
                {condition > 0 && <g opacity={condition}>{original}</g>}</>;
        }
        if (asset === ART.pond && health.lake < 56 && layer === 'rocks') {
            return <BareShore original={original} growth={seg(toK(health.lake), .08,.55)}/>;
        }
        if (asset === ART.pond && health.lake < 56 && layer === 'grass') {
            const k = toK(health.lake);
            return <>{k > .08 && <g opacity={seg(k,.08,.55)}>{original}</g>}
                {k < .36 && <g opacity={1-seg(k,.12,.36)}><Frog/></g>}</>;
        }
        if (asset === ART.cat && layer === 'head') {
            const down = 1-seg(toK(health.cat), .04,.48);
            if (down > 0) return <g transform={`translate(${-8*down} ${49*down}) rotate(${-18*down} 202 156)`}>
                {down < .75 && original}
                <g opacity={seg(down,.35,.75)}>
                    <image href={restingHead} width="512" height="512"/>
                    <SadFace/>
                </g>
            </g>;
        }
        return original;
    };
}

export function WorldLayers({ health, children }: { health: WorldHealth; children: ReactNode }) {
    const render = useMemo(() => worldLayers(health), [health]);
    return <PreviewLayers.Provider value={render}>{children}</PreviewLayers.Provider>;
}
