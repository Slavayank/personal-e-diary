import { t } from "../i18n";
import { formatDuration } from './format';

export function activityDuration(ms: number): string {
    if (ms === 0) return t("0 min");
    const minutes = Math.floor(ms / 60_000);
    if (minutes > 0) return formatDuration(minutes);
    const seconds = Math.floor(ms / 1000);
    return seconds > 0 ? `${seconds} ${t("s")}` : t("<1 s");
}

export function shiftActivityDate(date: string, days: number): string {
    const clock = new Date(`${date}T00:00:00Z`);
    clock.setUTCDate(clock.getUTCDate() + days);
    return clock.toISOString().slice(0, 10);
}
