import { t } from "../i18n";
import { useEffect, useId, useRef, useState } from 'react';
import type { Task } from '../types';

export function FocusTaskPicker({ tasks, value, disabled, onChange }: { tasks: Task[]; value: string; disabled: boolean; onChange: (id: string) => void }) {
    const [open, setOpen] = useState(false), [query, setQuery] = useState('');
    const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
    const id = useId();
    useEffect(() => {
        const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
    }, []);
    useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
    const choose = (next: string) => { onChange(next); setOpen(false); setQuery(''); trigger.current?.focus(); };
    const items = [{ id: '', title: t("Free focus") }, ...tasks].filter(t => t.title.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
    return <div ref={root} className="focus-task-picker" onKeyDown={event => {
        if (open && event.key === 'Tab') {
            event.preventDefault(); setOpen(false);
            if (event.shiftKey) trigger.current?.focus();
            else root.current?.closest('.focus-timer')?.querySelector<HTMLButtonElement>('.focus-timer__controls button:not(:disabled)')?.focus();
        }
        if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
        if (open && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && (event.target as HTMLElement).getAttribute('role') === 'option') {
            event.preventDefault(); const options = [...root.current!.querySelectorAll<HTMLButtonElement>('[role=option]')];
            const index = options.indexOf(event.target as HTMLButtonElement);
            options[event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]?.focus();
        }
    }}>
        <button ref={trigger} type="button" className="focus-task-picker__trigger" disabled={disabled} aria-label={t("Choose a focus task")} aria-haspopup="listbox" aria-expanded={open} aria-controls={id}
            onClick={() => setOpen(v => !v)}><span>{tasks.find(t => t.id === value)?.title ?? (value ? t("Selected task unavailable") : t("Choose task"))}</span><span aria-hidden="true">⌄</span></button>
        {open && <div className="focus-task-picker__popup">
            <input type="search" autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder={t("Find a task…")} aria-label={t("Search tasks")} onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); root.current?.querySelector<HTMLButtonElement>('[role=option]')?.focus(); } }} />
            <div id={id} role="listbox" aria-label={t("Focus tasks")}>
                {items.map(task => <button type="button" key={task.id} role="option" tabIndex={value === task.id ? 0 : -1} aria-selected={value === task.id} onClick={() => choose(task.id)}>{task.title}</button>)}
                {!items.length && <p>{t("No results")}</p>}
            </div>
        </div>}
    </div>;
}
