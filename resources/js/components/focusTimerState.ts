import { t } from "../i18n";
export const presets = [45, 60, 180] as const;
export type Minutes = (typeof presets)[number];
export const sounds = { rain: t("Rain"), brown: t("Soft noise"), tone: t("Gentle tones"), none: t("No background audio") };
export type FocusSound = keyof typeof sounds;
export interface FocusSession {
    minutes: Minutes;
    sound: FocusSound;
    taskId: string;
    phase: 'ready' | 'running' | 'paused' | 'finished';
    remaining: number;
    deadline: number | null;
}

export const initialTimer = (minutes: Minutes = 45): FocusSession =>
    ({ minutes, sound: 'rain', taskId: '', phase: 'ready', remaining: minutes * 60000, deadline: null });

export const remainingTime = (session: FocusSession, now: number): number =>
    session.phase === 'running' && session.deadline !== null
        ? Math.min(session.minutes * 60000, Math.max(0, session.deadline - now)) : session.remaining;

export const startTimer = (session: FocusSession, now: number): FocusSession => {
    const remaining = session.phase === 'paused' ? session.remaining : session.minutes * 60000;
    return { ...session, phase: 'running', remaining, deadline: now + remaining };
};

export const pauseTimer = (session: FocusSession, now: number): FocusSession => {
    const remaining = remainingTime(session, now);
    return { ...session, phase: remaining === 0 ? 'finished' : 'paused', deadline: null, remaining };
};

export const restoreTimer = (encoded: string | null, now: number): FocusSession => {
    try {
        const value = JSON.parse(encoded ?? 'null') as FocusSession | null;
        if (!value || !presets.includes(value.minutes) || !Object.hasOwn(sounds, value.sound)
            || typeof value.taskId !== 'string' || value.taskId.length > 256
            || !['ready', 'running', 'paused', 'finished'].includes(value.phase)
            || !Number.isSafeInteger(value.remaining) || value.remaining < 0 || value.remaining > value.minutes * 60000) return initialTimer();
        if (value.phase === 'running') {
            if (typeof value.deadline !== 'number' || !Number.isSafeInteger(value.deadline)) return initialTimer();
            return value.deadline <= now ? pauseTimer(value, now) : value;
        }
        if (value.deadline !== null || (value.phase === 'paused' && value.remaining === 0)) return initialTimer();
        return { ...value, remaining: value.phase === 'ready' ? value.minutes * 60000 : value.phase === 'finished' ? 0 : value.remaining };
    } catch {
        return initialTimer();
    }
};
