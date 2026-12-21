import { t } from "../i18n";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { getActivity } from '../api';
import { Icon } from '../components/Icon';
import { Card, EmptyState, PageHeader } from '../components/ui';
import { activityDuration, shiftActivityDate } from '../lib/activity';
import { formatDateLong, formatDateShort, formatDateTime } from '../lib/format';
import type { ActivityHistory, ActivityRank } from '../types';

function Ranking({ title, rows, tone }: { title: string; rows: ActivityRank[]; tone: 'sky' | 'lilac' }) {
    return (
        <Card className={`tracker-ranking tracker-ranking--${tone}`}>
            <h2 className="card-title">{title}</h2>
            {rows.length === 0
                ? <p className="muted">{tone === 'sky' ? t("No data for this day") : t("No websites recognized on this day")}</p>
                : <ol className="tracker-ranking__list">
                    {rows.map(({ name, ms }) => (
                        <li key={name}>
                            <span>{name}</span><strong>{activityDuration(ms)}</strong>
                            <span className="tracker-ranking__track" aria-hidden="true">
                                <span style={{ width: `${ms / rows[0].ms * 100}%` }} />
                            </span>
                        </li>
                    ))}
                </ol>}
        </Card>
    );
}

export function TrackerPage({ today }: { today: string }) {
    const [range, setRange] = useState<7 | 30>(7);
    const [end, setEnd] = useState(today);
    const [selected, setSelected] = useState<string | null>(null);
    const [history, setHistory] = useState<ActivityHistory | null>(null);
    const [todayMs, setTodayMs] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [retry, setRetry] = useState(0);
    const chartScroll = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const controller = new AbortController();
        getActivity(end, range, controller.signal).then(result => {
            if (controller.signal.aborted) return;
            setHistory(result);
            if (end === today) setTodayMs(result.days.find(day => day.date === today)?.totalMs ?? null);
            setLoading(false);
        }).catch(() => {
            if (controller.signal.aborted) return;
            setError(true);
            setLoading(false);
        });
        return () => controller.abort();
    }, [end, range, retry, today]);

    useLayoutEffect(() => {
        const chart = chartScroll.current;
        if (chart && !loading) chart.scrollLeft = chart.scrollWidth;
    }, [loading]);

    function move(next: string, length: 7 | 30) {
        setSelected(null);
        setError(false);
        setLoading(true);
        setEnd(next);
        setRange(length);
        setRetry(value => value + 1);
    }

    const start = shiftActivityDate(end, 1 - range);
    const dates = Array.from({ length: range }, (_, index) => shiftActivityDate(start, index));
    const byDate = new Map(history?.days.map(day => [day.date, day]));
    const chosen = selected ?? (end === today ? today : history?.days.at(-1)?.date ?? end);
    const day = byDate.get(chosen);
    const hour = 3_600_000;
    const step = Math.max(1, Math.ceil(Math.max(0, ...(history?.days.map(entry => entry.totalMs) ?? [])) / (4 * hour))) * hour;
    const scale = 4 * step;

    return (
        <div className="tracker-page">
            <PageHeader kicker={formatDateLong(today)} title={t("Activity tracker")} />
            <Card className="tracker-hero">
                <div>
                    <span className="tracker-hero__label">{t("PC time today")}</span>
                    <strong className="tracker-hero__time">{todayMs === null ? '—' : activityDuration(todayMs)}</strong>
                </div>
                <div className="tracker-hero__aside">
                    <span className="tracker-hero__icon"><Icon name="tracker" size={32} /></span>
                    {history?.syncedAt && <span>{t("Updated")} {formatDateTime(history.syncedAt)}</span>}
                </div>
            </Card>
            <Card className="tracker-history">
                <header className="tracker-history__head">
                    <h2 className="card-title">{t("Time by day")}</h2>
                    <div className="tracker-switch" aria-label={t("Period")}>
                        <button type="button" aria-pressed={range === 7} onClick={() => move(today, 7)}>{t("Week")}</button>
                        <button type="button" aria-pressed={range === 30} onClick={() => move(today, 30)}>{t("Month")}</button>
                    </div>
                </header>
                <div className="tracker-history__period">
                    <span>{formatDateShort(start)} — {formatDateShort(end)}</span>
                    <div className="tracker-history__arrows">
                        <button className="icon-button" type="button" aria-label={t("Previous period")} disabled={!history?.earliest || history.earliest >= start} onClick={() => move(shiftActivityDate(end, -range), range)}><Icon name="chevron-left" size={18} /></button>
                        <button className="icon-button" type="button" aria-label={t("Next period")} disabled={end === today} onClick={() => move(shiftActivityDate(end, range) > today ? today : shiftActivityDate(end, range), range)}><Icon name="chevron-right" size={18} /></button>
                    </div>
                </div>
                {loading ? <p role="status" className="tracker-history__message">{t("Loading activity…")}</p>
                    : error ? <div className="inline-error" role="alert">{t("Could not load activity.")} <button className="link-button" type="button" onClick={() => move(end, range)}>{t("Retry")}</button></div>
                    : !history?.earliest ? <EmptyState title={t("Waiting for the first report")} text={t("Connect the desktop widget or start the manual timer.")} action={<a className="button button--soft" href="#settings">{t("Connect device")}</a>} />
                    : <div className="tracker-chart">
                        <div className="tracker-chart__axis" aria-hidden="true">{[4, 3, 2, 1, 0].map(mark => <span key={mark}>{mark * step / hour} {t("h")}</span>)}</div>
                        <div className="tracker-chart__scroll" ref={chartScroll}>
                            <div className={`tracker-chart__bars${range === 30 ? ' tracker-chart__bars--month' : ''}`} style={{ '--columns': range } as CSSProperties}>
                                {dates.map((date, index) => {
                                    const total = byDate.get(date)?.totalMs;
                                    return <button type="button" key={date} aria-pressed={chosen === date} aria-label={`${formatDateLong(date)}, ${total === undefined ? t("no data") : activityDuration(total)}`} title={total === undefined ? t("No data") : activityDuration(total)} onClick={() => setSelected(date)}>
                                        <span className="tracker-chart__slot"><span className={total === undefined ? 'is-missing' : ''} style={{ height: `${(total ?? 0) / scale * 100}%` }} /></span>
                                        <span className="tracker-chart__day">{range === 7 || index % 5 === 0 || index === range - 1 ? date.slice(8).replace(/^0/, '') : '\u00a0'}</span>
                                    </button>;
                                })}
                            </div>
                        </div>
                    </div>}
            </Card>
            {!loading && !error && history?.earliest && (
                <section className="tracker-detail" aria-live="polite">
                    <header><h2>{formatDateLong(chosen)}</h2><span>{day ? activityDuration(day.totalMs) : t("No data")}</span></header>
                    <div className="tracker-rankings">
                        <Ranking title={t("Apps")} rows={day?.apps ?? []} tone="sky" />
                        <Ranking title={t("Top websites")} rows={day?.sites ?? []} tone="lilac" />
                    </div>
                    {day && day.systemMs > 0 && <div className="tracker-system">
                        <span>{t("Windows interface")}</span><strong>{activityDuration(day.systemMs)}</strong>
                    </div>}
                </section>
            )}
        </div>
    );
}
