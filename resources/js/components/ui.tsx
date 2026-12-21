import type { ReactNode } from 'react';

export const Card = ({
    children,
    className = '',
    as: Tag = 'section',
}: {
    children: ReactNode;
    className?: string;
    as?: 'section' | 'article' | 'div' | 'aside';
}) => <Tag className={`card ${className}`.trim()}>{children}</Tag>;

export const CardHead = ({
    title,
    aside,
}: {
    title: ReactNode;
    aside?: ReactNode;
}) => (
    <header className="card-head">
        <h2 className="card-title">{title}</h2>
        {aside !== undefined && <div className="card-aside">{aside}</div>}
    </header>
);

export const EmptyState = ({
    title,
    text,
    action,
}: {
    title: string;
    text: string;
    action?: ReactNode;
}) => (
    <div className="empty-state">
        <span className="empty-state__spark" aria-hidden="true">
            ✦
        </span>
        <h3>{title}</h3>
        <p>{text}</p>
        {action}
    </div>
);

export const PageHeader = ({
    kicker,
    title,
    titleLanguage,
    subtitle,
    aside,
}: {
    kicker: string;
    title: string;
    titleLanguage?: string;
    subtitle?: ReactNode;
    aside?: ReactNode;
}) => (
    <header className="page-head">
        <div className="page-head__text">
            <p className="page-kicker">{kicker}</p>
            <h1 className="page-title" lang={titleLanguage}>{title}</h1>
            {subtitle !== undefined && <div className="page-sub">{subtitle}</div>}
        </div>
        {aside !== undefined && <div className="page-head__aside">{aside}</div>}
    </header>
);

export const Skeleton = ({ className = '' }: { className?: string }) => (
    <span className={`skeleton ${className}`.trim()} aria-hidden="true" />
);
