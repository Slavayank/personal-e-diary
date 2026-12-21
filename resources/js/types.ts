export interface ActivityRank {
    name: string;
    ms: number;
}

export interface ActivityDay {
    date: string;
    totalMs: number;
    systemMs: number;
    apps: ActivityRank[];
    sites: ActivityRank[];
}

export interface ActivityHistory {
    days: ActivityDay[];
    earliest: string | null;
    syncedAt: string | null;
}
export type Task={id:string;title:string;date:string;completed:boolean}
export type DiaryStage='morning'|'rest'|'evening'
export type DayFacts={stageTimes:Partial<Record<DiaryStage,string>>}
