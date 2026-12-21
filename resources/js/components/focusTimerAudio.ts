import type { FocusSound } from './focusTimerState';

export interface FocusAudio {
    stop: () => void;
    finish: () => void;
}

// Both the ambience stop and bell are scheduled on the audio clock. Throttled JS ticks cannot postpone them.
export const playFocusAudio = (sound: FocusSound, deadline: number, onFailure: () => void): FocusAudio => {
    const context = new AudioContext();
    const sources: AudioScheduledSourceNode[] = [];
    let stopped = false;
    let scheduledEnd: number | null = null;

    const clear = () => {
        for (const source of sources.splice(0)) {
            source.onended = null;
            try { source.stop(); } catch { /* Already ended. */ }
            source.disconnect();
        }
    };
    const stop = () => {
        if (stopped) return;
        stopped = true;
        clear();
        void context.close().catch(() => {});
    };
    const bell = (when: number) => {
        [523.25, 783.99].forEach((frequency, index) => {
            const start = when + index * 0.18;
            const osc = context.createOscillator();
            const gain = context.createGain();
            osc.frequency.value = frequency;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.exponentialRampToValueAtTime(0.085, start + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.8);
            osc.connect(gain).connect(context.destination);
            sources.push(osc);
            if (index === 1) osc.onended = stop;
            osc.start(start);
            osc.stop(start + 0.83);
        });
    };
    const schedule = () => {
        if (stopped) return;
        const now = context.currentTime;
        const seconds = Math.max(0, (deadline - Date.now()) / 1000);
        const end = now + seconds;
        scheduledEnd = end;
        if (sound !== 'none' && seconds > 0) {
            const out = context.createGain();
            const level = sound === 'tone' ? 0.025 : 0.15;
            out.gain.setValueAtTime(0, now);
            out.gain.linearRampToValueAtTime(level, now + Math.min(0.2, seconds / 3));
            out.gain.setValueAtTime(level, end - Math.min(0.15, seconds / 3));
            out.gain.linearRampToValueAtTime(0, end);
            out.connect(context.destination);
            if (sound === 'tone') {
                for (const frequency of [174.61, 261.63]) {
                    const osc = context.createOscillator();
                    osc.frequency.value = frequency;
                    osc.connect(out);
                    sources.push(osc);
                    osc.start(now);
                    osc.stop(end);
                }
            } else {
                const buffer = context.createBuffer(1, Math.round(context.sampleRate * 3), context.sampleRate);
                const channel = buffer.getChannelData(0);
                let last = 0;
                for (let i = 0; i < channel.length; i++) {
                    const white = Math.random() * 2 - 1;
                    last = (last + 0.027 * white) / 1.027;
                    channel[i] = sound === 'brown' ? last * 3.5 : white;
                }
                const filter = context.createBiquadFilter();
                filter.type = sound === 'rain' ? 'bandpass' : 'lowpass';
                filter.frequency.value = sound === 'rain' ? 3100 : 1200;
                filter.Q.value = 0.45;
                const noise = context.createBufferSource();
                noise.buffer = buffer;
                noise.loop = true;
                noise.connect(filter).connect(out);
                sources.push(noise);
                noise.start(now);
                noise.stop(end);
            }
        }
        bell(end + 0.04);
    };

    void context.resume().then(schedule).catch(() => {
        if (!stopped) { stop(); onFailure(); }
    });
    return {
        stop,
        finish: () => {
            // After system sleep the audio clock can lag behind the wall clock.
            if (stopped || scheduledEnd === null || context.currentTime >= scheduledEnd - 0.05) return;
            clear();
            scheduledEnd = context.currentTime;
            bell(scheduledEnd + 0.02);
        },
    };
};
