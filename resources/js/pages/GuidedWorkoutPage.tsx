import { t } from "../i18n";
import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '../components/ui';
import type { GuidedWorkout } from '../workouts/types';
export type WorkoutsState={prefix:string;overview:{playlist:GuidedWorkout[],writable:boolean};finishGuided:(id:string,video:string)=>Promise<boolean>;guidedPending:boolean};
import { loadYoutube, type YoutubePlayer } from '../workouts/youtube';

const timeLabel = (value: number) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;

const storedTime = (key: string, duration: number | null, startAt: number) => {
    try {
        const time = Number(localStorage.getItem(key));
        return Number.isFinite(time) && time >= startAt && (duration === null || time < duration - 5) ? time : startAt;
    } catch {
        return startAt;
    }
};

const storeTime = (key: string, time: number) => {
    try { localStorage.setItem(key, String(time)); }
    catch { /* Playback remains available when browser storage is disabled. */ }
};

const Player = ({ workout, state, onComplete }: { workout: GuidedWorkout; state: WorkoutsState; onComplete: () => void }) => {
    const key = `${state.prefix}video.${workout.videoId}`;
    const [start] = useState(() => storedTime(key, workout.seconds, workout.startAt ?? 0));
    const [time, setTime] = useState(start);
    const [duration, setDuration] = useState(workout.seconds);
    const [ended, setEnded] = useState(false);
    const [error, setError] = useState('');
    const host = useRef<HTMLDivElement>(null);
    const confirmationId = useRef<string | null>(null);
    const lastSaved = useRef(start);

    useEffect(() => {
        const view = host.current;
        if (view === null) return;
        const frame = document.createElement('iframe');
        const options = new URLSearchParams({ autoplay: '1', playsinline: '1', enablejsapi: '1', origin: window.location.origin, start: String(Math.floor(start)) });
        frame.src = `https://www.youtube-nocookie.com/embed/${workout.videoId}?${options}`;
        frame.title = `${t("Video workout ·")} ${workout.coach}`;
        frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        view.replaceChildren(frame);
        let player: YoutubePlayer | undefined;
        let stopped = false;
        let timer: number | undefined;
        loadYoutube().then((api) => {
            if (stopped) return;
            player = new api.Player(frame, { events: {
                onStateChange: ({ data }) => { if (data === 0) setEnded(true); else if (data === 1) setEnded(false); },
                onError: () => setError(t("Open the video directly on YouTube.")),
            } });
            timer = window.setInterval(() => {
                const elapsed = player?.getCurrentTime?.();
                if (typeof elapsed !== 'number' || !Number.isFinite(elapsed)) return;
                const measured = player?.getDuration?.() ?? 0;
                const limit = workout.seconds ?? (measured > 0 && Number.isFinite(measured) ? measured : null);
                if (limit !== null) setDuration(limit);
                const position = Math.max(0, Math.floor(Math.min(limit ?? elapsed, elapsed)));
                setTime(position);
                if (Math.abs(position - lastSaved.current) >= 3) {
                    lastSaved.current = position;
                    storeTime(key, position);
                }
            }, 500);
        }).catch(() => { if (!stopped) setError(t("If necessary, open the video directly on YouTube.")); });
        return () => {
            stopped = true;
            window.clearInterval(timer);
            player?.destroy?.();
            view.replaceChildren();
        };
    }, [key, start, workout.coach, workout.seconds, workout.videoId]);

    const confirm = async () => {
        setError('');
        try {
            confirmationId.current ??= crypto.randomUUID();
            if(!await state.finishGuided(confirmationId.current, workout.id))return;
            storeTime(key, 0);
            onComplete();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : t("Could not save workout."));
        }
    };

    const source = `https://www.youtube.com/watch?v=${workout.videoId}${start > 0 ? `&t=${Math.floor(start)}s` : ''}`;
    return (
        <section className="guided-player" aria-label={t("Video workout")}>
            <div ref={host} className="guided-player__video" />
            <div className="guided-player__info">
                <div className="guided-player__progress" aria-label={t("Workout progress")}>
                    <span>{timeLabel(time)}{duration !== null && ` / ${timeLabel(duration)}`}</span>
                    {duration !== null && <progress max={duration} value={time} aria-label={t("Elapsed time")} />}
                </div>
                <div className="guided-player__cue" aria-live="polite">
                    <h2>{ended ? t("Workout complete") : t("Follow the coach")}</h2>
                    <p>{ended ? t("Great work! Log the workout to see it in your journal.") : workout.cue}</p>
                </div>
                {error && <p role="alert">{error}</p>}
                <div className="guided-player__actions">
                    {state.overview?.writable && <button type="button" className={`button ${ended ? 'button--primary' : 'button--soft'}`} onClick={confirm}>{t("I completed this workout")}</button>}
                    <a href={source} target="_blank" rel="noreferrer">{t("Watch on YouTube")}</a>
                </div>
            </div>
        </section>
    );
};

export const GuidedWorkoutPage = ({ state }: { state: WorkoutsState }) => {
    const [confirmed, setConfirmed] = useState(false);
    const [selected, setSelected] = useState<string | null>(null);
    const playlist = state.overview?.playlist ?? [];
    const index = Math.max(0, playlist.findIndex(video => video.id === selected));
    const workout = playlist[index];
    const next = () => {
        setSelected(playlist[(index + 1) % playlist.length].id);
        setConfirmed(false);
    };
    return (
        <div className="workouts-page guided-workout-page">
            <PageHeader kicker={t("Guided workout")} title={workout?.title ?? t("Full-body workout")}
                subtitle={workout && (workout.seconds === null ? workout.coach : `${workout.coach} · ${timeLabel(workout.seconds)} ${t("· no equipment")}`)}
                aside={<a className="button button--soft" href="#home">{t("← Home")}</a>} />
            {confirmed || state.guidedPending ? (
                <section className="card guided-workout-page__complete" role="status">
                    <h2>{state.guidedPending ? t("Saving workout") : t("Workout saved")}</h2>
                    <p>{state.guidedPending ? t("Your entry will appear after syncing.") : t("Your workout is in your journal.")}</p>
                    {!state.guidedPending && <a href="#diary" className="button button--primary">{t("Open journal")}</a>}
                </section>
            ) : workout ? <Player key={workout.id} workout={workout} state={state} onComplete={() => { setSelected(workout.id); setConfirmed(true); }} /> : null}
            <div className="guided-workout-page__navigation">
                <button type="button" className="button button--soft" disabled={!workout || state.guidedPending} onClick={next}>
                    {t("Next video →")}
                </button>
            </div>
        </div>
    );
};