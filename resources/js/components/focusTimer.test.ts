import { describe, expect, it } from 'vitest';
import { initialTimer, pauseTimer, remainingTime, restoreTimer, startTimer } from './focusTimerState';

describe('focus session', () => {
    it('uses the deadline after a delayed background tick and after a reload', () => {
        const started = startTimer(initialTimer(45), 1000);
        const returnedAt = 1000 + 44 * 60000 + 450;
        expect(remainingTime(started, returnedAt)).toBe(59550);
        expect(restoreTimer(JSON.stringify(started), returnedAt)).toEqual(started);
        expect(restoreTimer(JSON.stringify(started), 1000 + 45 * 60000).phase).toBe('finished');
    });

    it('holds the exact remaining time while paused and resumes from it', () => {
        const paused = pauseTimer(startTimer(initialTimer(180), 100), 200);
        expect(paused.phase).toBe('paused');
        expect(remainingTime(paused, 1000000)).toBe(180 * 60000 - 100);
        const resumed = startTimer(paused, 12000);
        expect(resumed.deadline).toBe(12000 + 180 * 60000 - 100);
        expect(pauseTimer(resumed, resumed.deadline! + 99).phase).toBe('finished');
    });

    it('ignores malformed or unsupported stored sessions', () => {
        expect(restoreTimer('{', 500)).toEqual(initialTimer(45));
        expect(restoreTimer(JSON.stringify({...initialTimer(60), minutes: 10}), 500)).toEqual(initialTimer(45));
        expect(restoreTimer(JSON.stringify({...initialTimer(60), phase: 'running', deadline: null}), 500)).toEqual(initialTimer(45));
    });
});
