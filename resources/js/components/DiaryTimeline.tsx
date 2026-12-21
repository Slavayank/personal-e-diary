import { t } from "../i18n";
import { useEffect, useRef, useState } from 'react';
import { APP_TIMEZONE, formatTime } from '../lib/format';
import type { DayFacts, DiaryStage } from '../types';
import type { IconName } from './Icon';

export const stages: Record<DiaryStage, { label: string; title: string; icon: IconName }> = {
    morning: { label: t("Start day"), title: t("Day started"), icon: 'sun' },
    rest: { label: t("Take a break"), title: t("Break"), icon: 'moon' },
    evening: { label: t("Close day"), title: t("Day review"), icon: 'spark' },
};
export const stageOrder: DiaryStage[] = ['morning', 'rest', 'evening'];

const gameDate = new Intl.DateTimeFormat('sv-SE', { timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const position = (time: string) => {
    const [hour, minute] = time.split(':').map(Number);
    return `${(hour * 60 + minute) / 1439 * 100}%`;
};

export function DiaryTimeline({ date, times, onNewDay }: {
    date: string; times: NonNullable<DayFacts['stageTimes']>; onNewDay: () => void;
}) {
    const [now, setNow] = useState(() => new Date());
    const refresh = useRef(onNewDay);
    refresh.current = onNewDay;
    useEffect(() => {
        const tick = () => {
            const clock = new Date();
            setNow(clock);
            if (gameDate.format(clock) !== date) refresh.current();
        };
        tick();
        const timer = window.setInterval(tick, 15000);
        window.addEventListener('focus', tick);
        return () => { window.clearInterval(timer); window.removeEventListener('focus', tick); };
    }, [date]);
    const time = formatTime(now.toISOString());
    return <div className="diary-clock" aria-label={t("Local time of day")}>
        <div className="diary-clock__rail">
            <div className="diary-clock__elapsed" style={{ width: position(time) }} />
            {stageOrder.map((stage, index) => {
                const stamp = times[stage];
                if (!stamp) return null;
                const mark = formatTime(stamp);
                const label = `${stages[stage].title} · ${mark}`;
                return <span key={stage} className={`diary-clock__mark diary-accent--${stage}`}
                    style={{ left: position(mark), top: 4 + index * 6 }} title={label} aria-label={label} role="img" />;
            })}
            <span className="diary-clock__cursor" style={{ left: position(time) }}>
                <time dateTime={now.toISOString()} aria-label={`${t("Now")} ${time}`}>{time}</time>
            </span>
        </div>
        <div className="diary-clock__ticks" aria-hidden="true">
            {['00:00', '06:00', '12:00', '18:00', '23:59'].map(label => <span key={label}>{label}</span>)}
        </div>
    </div>;
}
