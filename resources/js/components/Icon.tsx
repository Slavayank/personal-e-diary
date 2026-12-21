import type { ReactNode, SVGProps } from 'react';

export type IconName =
    | 'home'
    | 'tracker'
    | 'calendar'
    | 'books'
    | 'music'
    | 'book'
    | 'wallet'
    | 'pen'
    | 'heart'
    | 'settings'
    | 'logout'
    | 'chevron-left'
    | 'chevron-right'
    | 'check'
    | 'close'
    | 'minus'
    | 'external'
    | 'plus'
    | 'refresh'
    | 'sun'
    | 'moon'
    | 'steps'
    | 'bowl'
    | 'spark'
    | 'flame'
    | 'arrow-right'
    | 'lock'
    | 'menu';

const paths: Record<IconName, ReactNode> = {
    flame: <>
        <path d="M13.5 2.5c.4 3.8 5.3 5.3 5.3 11.1a6.8 6.8 0 0 1-13.6 0c0-3.1 1.8-5.8 3.5-7.3.2 1.8.8 3 1.7 3.6.1-3.2 1.2-5.5 3.1-7.4Z" fill="currentColor" stroke="none" />
        <path d="M12.7 11c0 2.3 2.7 3.1 2.7 5.4a3.4 3.4 0 0 1-6.8 0c0-1.6.9-2.9 1.7-3.6.1 1 .5 1.4 1 1.7.1-1.5.6-2.7 1.4-3.5Z" fill="var(--flame-core, #ffdb77)" stroke="none" />
    </>,
    books: <>
        <rect x="3" y="4" width="4.5" height="16" rx="1" />
        <path d="M7.5 6h4v14h-4M3 8h4.5M3 16h4.5" />
        <rect x="13" y="5" width="4.5" height="15" rx="1" transform="rotate(-15 13 5)" />
    </>,
    music: <>
        <path d="M9 17V6l11-3v11M9 10l11-3" />
        <ellipse cx="6" cy="17.5" rx="3" ry="2.5" />
        <ellipse cx="17" cy="14.5" rx="3" ry="2.5" />
    </>,
    tracker: <path d="M4 20h16M6 16v-4m6 4V6m6 10V9" />,
    home: (
        <>
            <path d="M3.5 10.5 12 3.5l8.5 7" />
            <path d="M5.5 9.2v10.3h13V9.2" />
            <path d="M9.8 19.5v-5.8h4.4v5.8" />
        </>
    ),
    calendar: (
        <>
            <rect x="3.5" y="5.5" width="17" height="15" rx="3" />
            <path d="M8 3.5v4M16 3.5v4M3.5 10h17" />
            <path d="M8 14h.01M12 14h.01M16 14h.01M8 17.2h.01M12 17.2h.01" />
        </>
    ),
    book: (
        <>
            <rect x="5" y="3.5" width="14" height="17" rx="2" />
            <path d="M8.5 3.5v17M12 8h4m-4 4h4" />
        </>
    ),
    wallet: (
        <>
            <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 17.5z" />
            <path d="M4 8h13.5" />
            <circle cx="16.5" cy="13.5" r="1.2" />
        </>
    ),
    pen: (
        <>
            <path d="m4 20 4.2-1 10.9-10.9a2.1 2.1 0 0 0-3-3L5.2 16z" />
            <path d="m14.8 6.5 3 3" />
        </>
    ),
    heart: <path d="M12 20s-7.5-4.6-7.5-9.5A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 2.9C19.5 15.4 12 20 12 20Z" />,
    settings: (
        <>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
        </>
    ),
    logout: (
        <>
            <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" />
            <path d="M14 8l4 4-4 4M18 12H9" />
        </>
    ),
    'chevron-left': <path d="M14.5 6 8.5 12l6 6" />,
    'chevron-right': <path d="m9.5 6 6 6-6 6" />,
    check: <path d="m5 12.5 4.2 4L19 7" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    minus: <path d="M6 12h12" />,
    external: (
        <>
            <path d="M14 4h6v6" />
            <path d="m20 4-8.5 8.5" />
            <path d="M19 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5h4.5" />
        </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    refresh: (
        <>
            <path d="M20 7.5V4m0 0h-3.5M20 4l-3.2 3.2a6.5 6.5 0 1 0 1.6 6.6" />
        </>
    ),
    sun: (
        <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </>
    ),
    moon: <path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2Z" />,
    steps: <path d="M3 12.2h3.4l1.9-5.4 3.1 10 2.2-6.2 2.1 3.1H21" />,
    bowl: (
        <>
            <path d="M4 11h16a8 8 0 0 1-16 0Z" />
            <path d="M8 7.5c0-1 .6-1.4.6-2.5M12 7.5c0-1.2.7-1.6.7-3M16 7.5c0-1 .6-1.4.6-2.5" />
        </>
    ),
    spark: <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9z" />,
    'arrow-right': <path d="M5 12h13M13 7l5 5-5 5" />,
    lock: (
        <>
            <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
        </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};

export const Icon = ({ name, size = 20, className, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        {...props}
    >
        {paths[name]}
    </svg>
);
