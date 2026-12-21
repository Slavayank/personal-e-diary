import { t } from "../i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Task } from '../types';
const compareTasks = (a:Task,b:Task)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title);
import { FocusTaskPicker } from './FocusTaskPicker';
import { playFocusAudio, type FocusAudio } from './focusTimerAudio';
import {
    initialTimer, pauseTimer, presets, remainingTime, restoreTimer, sounds, startTimer,
    type FocusSession, type FocusSound,
} from './focusTimerState';
import '../../css/focus-timer.css';

const readSaved = (key: string): FocusSession => {
    try { return restoreTimer(localStorage.getItem(key), Date.now()); } catch { return initialTimer(); }
};

export const useFocusTimer = (ownerId: number) => {
    const key = 'diary.focus.v1.' + ownerId;
    const [session, setSession] = useState(() => readSaved(key));
    const [now, setNow] = useState(Date.now);
    const [audioEnabled, setAudioEnabled] = useState(false);
    const [audioError, setAudioError] = useState('');
    const sessionRef = useRef(session);
    const audio = useRef<FocusAudio | null>(null);

    const change = useCallback((next: FocusSession, save = true) => {
        sessionRef.current = next;
        setNow(Date.now());
        setSession(next);
        if (save) {
            try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Timer still runs in this tab. */ }
        }
    }, [key]);

    const silence = useCallback(() => {
        audio.current?.stop();
        audio.current = null;
        setAudioEnabled(false);
        setAudioError('');
    }, []);

    const enableAudio = (next: FocusSession) => {
        silence();
        if (next.deadline === null) return;
        const failed = () => { setAudioEnabled(false); setAudioError(t("The browser blocked audio. The timer is still running.")); };
        try {
            audio.current = playFocusAudio(next.sound, next.deadline, failed);
            setAudioEnabled(true);
        } catch {
            failed();
        }
    };

    useEffect(() => () => { audio.current?.stop(); }, []);

    useEffect(() => {
        const sync = (event: StorageEvent) => {
            if (event.key !== key) return;
            const next = restoreTimer(event.newValue, Date.now());
            if (next.phase === 'finished' && sessionRef.current.phase === 'running') audio.current?.finish();
            else silence();
            change(next, false);
        };
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, [change, key, silence]);

    useEffect(() => {
        if (session.phase !== 'running') return;
        const tick = () => {
            const time = Date.now();
            const current = sessionRef.current;
            if (current.phase !== 'running') return;
            if (remainingTime(current, time) === 0) {
                audio.current?.finish();
                change(pauseTimer(current, time));
            } else {
                setNow(time);
            }
        };
        const interval = window.setInterval(tick, 500);
        document.addEventListener('visibilitychange', tick);
        window.addEventListener('pageshow', tick);
        tick();
        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', tick);
            window.removeEventListener('pageshow', tick);
        };
    }, [session.phase, session.deadline, change]);

    const start = () => {
        const next = startTimer(sessionRef.current, Date.now());
        enableAudio(next);
        change(next);
    };
    const pause = () => {
        const next = pauseTimer(sessionRef.current, Date.now());
        if (next.phase === 'finished') audio.current?.finish();
        else silence();
        change(next);
    };
    const reset = () => {
        silence();
        change({ ...session, phase: 'ready', remaining: session.minutes * 60000, deadline: null });
    };
    return {
        session, remaining: remainingTime(session, now), change, start, pause, reset, audioEnabled, audioError,
        enableAudio: () => enableAudio(session), silence,
    };
};

type Timer = ReturnType<typeof useFocusTimer>;

const formatTime = (milliseconds: number) => {    const seconds = Math.ceil(milliseconds / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const tail = String(seconds % 60).padStart(2, '0');
    return hours ? hours + ':' + String(minutes).padStart(2, '0') + ':' + tail : String(minutes).padStart(2, '0') + ':' + tail;
};

const ControlIcon = ({ kind }: { kind: 'start' | 'pause' | 'stop' | 'restart' }) => <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'start' ? <path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/> : kind === 'pause' ? <><path d="M8 5v14M16 5v14" strokeWidth="4"/></> : kind === 'stop' ? <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/> : <><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></>}
</svg>;

export const FocusTimer = ({ timer, tasks }: { timer: Timer; tasks: Task[] }) => {
    const { session } = timer;
    const running = session.phase === 'running', paused = session.phase === 'paused';
    const editable = !running && !paused;
    const candidates = useMemo(() => tasks.filter(task => !task.completed).sort(compareTasks), [tasks]);
    const progress = session.phase === 'ready' ? 0 : Math.max(0, Math.min(1, 1 - timer.remaining / (session.minutes * 60000)));
    return <section className={`card day-card focus-timer ${running ? 'is-running' : ''}`} aria-label={t("Focus countdown")}>
        <header className="day-card__head"><h2 className="day-card__title">{t("Focus timer")}</h2></header>
        <div className="focus-timer__clock">
            <svg className="focus-timer__dial" viewBox="0 0 160 160" aria-hidden="true">
                <circle cx="80" cy="80" r="68" fill="none" stroke="white" opacity=".23" strokeWidth="8"/>
                <circle className="focus-timer__arc" cx="80" cy="80" r="68" fill="none" stroke="white" strokeWidth="8" strokeDasharray={2*Math.PI*68} strokeDashoffset={(1-progress)*2*Math.PI*68} transform="rotate(-90 80 80)"/>
            </svg>
            <div className="focus-timer__readout"><output role="timer" aria-label={t("Time remaining")} aria-live="off">{formatTime(timer.remaining)}</output><p role="status">{running ? t("Focus session running") : paused ? t("Paused") : session.phase === 'finished' ? t("Session complete") : t("Ready to start")}</p></div>
        </div>
        <FocusTaskPicker tasks={candidates} value={session.taskId} disabled={!editable} onChange={taskId => timer.change({...session, taskId})}/>
        <div className="focus-timer__controls">
            <fieldset className="focus-timer__presets" disabled={!editable}><legend className="sr-only">{t("Duration")}</legend>
                {presets.map(minutes => <button type="button" key={minutes} title={`${minutes} ${t("minutes")}`} aria-label={`${minutes} ${t("minutes")}`} aria-pressed={session.minutes===minutes} onClick={()=>timer.change({...initialTimer(minutes),sound:session.sound,taskId:session.taskId})}>{minutes===45?t("45m"):minutes===60?t("1h"):t("3h")}</button>)}
            </fieldset>
            <div className="focus-timer__actions">
                <button type="button" disabled={running} onClick={timer.start} aria-label={paused?t("Resume"):t("Start")} title={paused?t("Resume"):t("Start")}><ControlIcon kind="start"/></button>
                <button type="button" disabled={!running} onClick={timer.pause} aria-label={t("Pause")} title={t("Pause")}><ControlIcon kind="pause"/></button>
                <button type="button" disabled={session.phase==='ready'} onClick={timer.reset} aria-label={t("Stop")} title={t("Stop")}><ControlIcon kind="stop"/></button>
                <button type="button" onClick={()=>{timer.reset();timer.start();}} aria-label={t("Restart")} title={t("Restart")}><ControlIcon kind="restart"/></button>
            </div>
        </div>
        <div className="focus-timer__footer"><label className="focus-timer__field focus-timer__audio"><span className="sr-only">{t("Background audio")}</span><select aria-label={t("Background audio")} disabled={!editable} value={session.sound} onChange={event=>timer.change({...session,sound:event.target.value as FocusSound})}>{Object.entries(sounds).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
            {running && <button type="button" className="focus-timer__sound" onClick={timer.audioEnabled?timer.silence:timer.enableAudio}>{timer.audioEnabled?t("Mute"):t("Enable sound")}</button>}
        </div>
        {timer.audioError && <p role="status">{timer.audioError}</p>}
    </section>;
};
