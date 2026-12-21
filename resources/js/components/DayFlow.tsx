import { t } from "../i18n";
import { useState, useEffect } from "react";
import { DiarySunrise, sunriseDuration } from "./DiarySunrise";
import { DiarySunset, sunsetDuration } from "./DiarySunset";
import { DiaryTimeline, stageOrder, stages } from "./DiaryTimeline";
import { Icon } from "./Icon";
import { Card, CardHead } from "./ui";
import type { DiaryStage, DayFacts } from "../types";
import { formatTime, APP_TIMEZONE } from "../lib/format";
import "../../css/diary.css";
const celebrations = {
  morning: { Effect: DiarySunrise, duration: sunriseDuration },
  rest: { Effect: RestCelebration, duration: 2400 },
  evening: { Effect: DiarySunset, duration: sunsetDuration },
};

export function DayFlow({
  date,
  times,
  mark,
  onRefresh,
}: {
  date: string;
  times: DayFacts["stageTimes"];
  mark: (stage: DiaryStage, done: () => void) => void;
  onRefresh: () => void;
}) {
  const [burst, setBurst] = useState<DiaryStage | null>(null);
  const Effect = burst ? celebrations[burst].Effect : null;
  useEffect(() => {
    if (!burst) return;
    const handle = setTimeout(
      () => setBurst(null),
      celebrations[burst].duration,
    );
    return () => clearTimeout(handle);
  }, [burst]);
  return (
    <Card className="start-card diary-control">
      <CardHead
        title={t("Day timeline")}
        aside={<span className="diary-clock-zone">{APP_TIMEZONE}</span>}
      />
      <DiaryTimeline date={date} times={times} onNewDay={onRefresh} />
      <div className="diary-actions" role="group" aria-label={t("Day stages")}>
        {stageOrder.map((stage) => (
          <button
            key={stage}
            type="button"
            className={`diary-action diary-accent--${stage}${times[stage] ? " is-marked" : ""}`}
            disabled={!!times[stage]}
            onClick={() => mark(stage, () => setBurst(stage))}
          >
            <Icon name={stages[stage].icon} size={19} />
            <span>{stages[stage].label}</span>
            {times[stage] && (
              <time dateTime={times[stage]}>{formatTime(times[stage])}</time>
            )}
          </button>
        ))}
      </div>
      {Effect && <Effect />}
    </Card>
  );
}
function RestCelebration() {
  return (
    <div className="confetti celebration--rest" aria-hidden="true">
      {Array.from({ length: 28 }, (_, index) => (
        <span
          key={index}
          style={{
            left: `${(index * 37) % 100}%`,
            animationDelay: `${(index % 7) * 0.06}s`,
            transform: `rotate(${(index * 53) % 360}deg)`,
          }}
        >
          {index % 2 ? "🍰" : <i className="diary-pillow" />}
        </span>
      ))}
    </div>
  );
}
