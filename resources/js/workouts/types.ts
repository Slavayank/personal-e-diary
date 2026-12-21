export interface WorkoutChronicle {
    id: string;
    title: string;
    durationSeconds?: number | null;
    exercises: { name: string; unit: 'reps' | 'seconds'; sets: { value: number; weight: number | null }[] }[];
}

export interface GuidedWorkout {
    id: string;
    title: string;
    coach: string;
    videoId: string;
    seconds: number | null;
    startAt?: number | null;
    cue: string;
}

export interface WorkoutVideoSettings {
    videoId: string;
    link: string;
    title: string;
    seconds: number | null;
    startAt: number | null;
    builtIn: boolean;
}

export interface WorkoutOverview {
    writable: boolean;
    playlist: GuidedWorkout[];
    today: WorkoutChronicle[];
}
