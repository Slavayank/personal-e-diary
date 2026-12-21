import { t } from "../i18n";
import { useState, type FormEvent, type ReactNode } from "react";
import type { Item, State } from "../app";
import { Card, CardHead } from "../components/ui";
import { FocusTimer, useFocusTimer } from "../components/FocusTimer";
import { DayFlow } from "../components/DayFlow";
import { WorldLayers } from "../world-lab-layers";
import { MagicWorld } from "../magic-world/MagicWorld";
import { GuidedWorkoutPage } from "./GuidedWorkoutPage";
import { formatDateShort, formatDuration, formatTime } from "../lib/format";
import { shiftActivityDate as shift } from "../lib/activity";
import { stages } from "../components/DiaryTimeline";
import type { DayFacts } from "../types";
import "../../css/workouts.css";
import "../../css/modules.css";

type Props = {
  s: State;
  save: (kind: string, data: object, after?: () => void) => Promise<boolean>;
  remove: (item: Item) => ReactNode;
  pick: (date: string) => void;
  money: (value: number) => string;
};
const main = "button button--primary",
  soft = "button button--soft";
function form(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const ref = e.currentTarget;
  return {
    fields: Object.fromEntries(new FormData(ref)) as Record<string, string>,
    reset: () => ref.reset(),
  };
}
export function FocusDeck({
  timer,
  s,
  active,
  children,
}: {
  s: State;
  timer: ReturnType<typeof useFocusTimer>;
  active: boolean;
  children: ReactNode;
}) {
  const [flip, setFlip] = useState(false);
  const tasks = s.rows
    .filter((r) => r.kind === "task")
    .map((r) => ({
      id: String(r.id),
      date: r.date,
      title: r.data.title!,
      completed: !!r.data.done,
    }));
  return (
    <section className="deck-host" hidden={!active}>
      <div className={"day-focus" + (flip ? " is-flipped" : "")}>
        <button
          type="button"
          className={"day-focus__toggle " + soft}
          onClick={() => setFlip(!flip)}
        >
          {flip
            ? t("Back to plan")
            : timer.session.phase === "running"
              ? (""+t("Focus ·")+" ") + Math.ceil(timer.remaining / 60000) + (" "+t("min")+"")
              : t("Focus timer")}
        </button>
        <div className="day-focus__face day-focus__face--day" inert={flip}>
          {children}
        </div>
        <div className="day-focus__face day-focus__face--timer" inert={!flip}>
          <FocusTimer timer={timer} tasks={tasks} />
        </div>
      </div>
    </section>
  );
}
export function Flow({ s, save, pick }: Props) {
  const times: DayFacts["stageTimes"] = {};
  for (const row of s.rows)
    if (row.date === s.date && row.kind === "stage" && row.data.stage)
      times[row.data.stage] = row.data.at;
  if (s.date !== s.today)
    return (
      <Card>
        <CardHead title={t("Day timeline")} />
        {Object.entries(times).map(([k, stamp]) => (
          <p key={k}>
            {stages[k as keyof typeof stages].title} · {formatTime(stamp)}
          </p>
        ))}
        {!Object.keys(times).length && (
          <p className="muted">{t("No milestones recorded on this date.")}</p>
        )}
        <button className={soft} onClick={() => pick(s.today)}>
          {t("Go to today")}
        </button>
      </Card>
    );
  return (
    <DayFlow
      date={s.date}
      times={times}
      mark={(stage, done) => save("stage", { stage }, done)}
      onRefresh={() => pick("")}
    />
  );
}
export function World({ s }: Props) {
  if (!s.world) return null;
  return (
    <Card className="world-board">
      <div>
        <WorldLayers health={s.world}>
          <MagicWorld health={s.world} />
        </WorldLayers>
      </div>
      <section>
        <CardHead
          title={t("My world")}
          aside={<>+{s.points[s.date] || 0} {t("today")}</>}
        />
        <p>{t("Past 7 days")}</p>
        {Object.entries(s.world).map(([k, v], i) => (
          <div className="diary-world-track" key={k}>
            <span>
              {
                [
                  t("Wizard · health"),
                  t("House · finances"),
                  t("Workshop · tasks"),
                  t("Lake · journal"),
                  t("Cat · posts"),
                ][i]
              }
            </span>
            <progress value={v} max={100} />
            <b>{v}</b>
          </div>
        ))}
        <details>
          <summary>{t("Daily score")}</summary>
          <p>
            {t("Tasks +")}{s.summary.task} {t("· Journal +")}{s.summary.entry} {t("· Steps +")}
            {s.summary.health}
          </p>
          <small>
            {t("The colors reflect your last seven days. Each track starts at 50 and gains 5 per entry, up to 100. Daily points are calculated separately.")}
          </small>
        </details>
      </section>
    </Card>
  );
}
export function Rewards({ s, save, remove }: Props) {
  const month = s.date.slice(0, 7),
    score = Object.entries(s.points).reduce(
      (v, [k, x]) => v + (k.startsWith(month) && k <= s.date ? x : 0),
      0,
    );
  return (
    <Card>
      <CardHead title={t("Rewards")} aside={score + (" "+t("pts this month")+"")} />
      {s.rows
        .filter((r) => r.kind === "reward")
        .map((r) => (
          <div className="j-line" key={r.id}>
            <span>{r.data.title}</span>
            <progress max={r.data.target} value={score} />
            {score >= r.data.target! ? t("Achieved") : r.data.target + (" "+t("pts")+"")}
            {remove(r)}
          </div>
        ))}
      <form
        className="j-inline"
        onSubmit={(e) => {
          const { fields, reset } = form(e);
          save("reward", { ...fields, target: +fields.target }, reset);
        }}
      >
        <input name="title" required placeholder={t("Reward you want")} />
        <input
          name="target"
          required
          type="number"
          min="1"
          max="999999"
          placeholder={t("Points")}
        />
        <button className={soft}>{t("Add reward")}</button>
      </form>
    </Card>
  );
}
export function Agenda({ s, pick }: Props) {
  const tasks = s.rows.filter(
    (r) => r.kind === "task" && !r.data.done && r.date !== s.date,
  );
  return (
    <div className="j-two">
      {[t("Overdue"), t("Upcoming tasks")].map((name, i) => {
        const list = tasks.filter((r) =>
          i ? r.date > s.date : r.date < s.date,
        );
        return (
          <Card key={name}>
            <CardHead title={name} aside={list.length} />
            {list.length === 0 && (
              <small>{t("No tasks in the loaded period.")}</small>
            )}
            {list.map((r) => (
              <button
                key={r.id}
                className="j-line"
                onClick={() => pick(r.date)}
              >
                <b>{formatDateShort(r.date)}</b>
                <span>{r.data.title}</span>
              </button>
            ))}
          </Card>
        );
      })}
    </div>
  );
}
export function Blog({ s, save, remove }: Props) {
  const [query, search] = useState("");
  const posts = s.rows.filter((r) => r.kind === "post");
  const columns: Record<string, string> = {
    idea: t("Ideas"),
    work: t("In progress"),
    publish: t("To publish"),
    done: t("Published"),
  };
  return (
    <>
      <Card>
        <CardHead
          title={t("New topic")}
          aside={
            posts.filter(
              (r) =>
                r.data.status === "done" &&
                r.date.startsWith(s.date.slice(0, 7)),
            ).length + (" "+t("posts this month")+"")
          }
        />
        <form
          className="j-form"
          onSubmit={(e) => {
            const { fields, reset } = form(e);
            save("post", { ...fields, status: "idea" }, reset);
          }}
        >
          <input required name="title" placeholder={t("What would you like to write about?")} />
          <textarea name="notes" placeholder={t("Draft post")} />
          <button className={main}>{t("Add topic")}</button>
        </form>
      </Card>
      <div className="board-columns">
        {Object.entries(columns).map(([status, title]) => {
          const list = posts.filter((r) => r.data.status === status);
          return (
            <Card key={status}>
              <CardHead title={title} aside={list.length} />
              {!list.length && <small>{t("Nothing here yet")}</small>}
              {list.map((r) => (
                <article key={r.id}>
                  <b>{r.data.title}</b>
                  <p>{r.data.notes}</p>
                  <div className="j-line">
                    <select
                      aria-label={t("Publishing stage")}
                      value={status}
                      onChange={(e) =>
                        save("post", {
                          ...r.data,
                          id: r.id,
                          status: e.target.value,
                        })
                      }
                    >
                      {Object.entries(columns).map(([k, name]) => (
                        <option value={k} key={k}>
                          {name}
                        </option>
                      ))}
                    </select>
                    {remove(r)}
                  </div>
                </article>
              ))}
            </Card>
          );
        })}
      </div>
      <Card>
        <CardHead title={t("Topic library")} />
        <div className="j-form">
          <input
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder={t("Find a topic")}
          />
        </div>
        {posts
          .filter((r) =>
            (r.data.title + " " + (r.data.notes || ""))
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
          .map((r) => (
            <div className="j-line" key={r.id}>
              <span>{r.data.title}</span>
              {columns[r.data.status!]}
            </div>
          ))}
      </Card>
    </>
  );
}
export function Debts({ s, save, money, remove }: Props) {
  const debts = s.rows.filter((r) => r.kind === "debt");
  return (
    <Card>
      <CardHead
        title={t("Debts")}
        aside={
          (""+t("Remaining")+" ") +
          money(debts.reduce((a, r) => a + r.data.amount! - r.data.paid!, 0))
        }
      />
      {debts.map((r) => (
        <article key={r.id}>
          <div className="j-line">
            <span>{r.data.title}</span>
            <b>{money(r.data.amount! - r.data.paid!)}</b>
            {remove(r)}
          </div>
          <progress max={r.data.amount} value={r.data.paid} />
          <form
            className="j-inline"
            onSubmit={(e) => {
              const { fields } = form(e);
              save("debt", {
                ...r.data,
                id: r.id,
                date: r.date,
                paid: Math.round(+fields.paid * 100),
              });
            }}
          >
            <label>{t("Total repaid")}</label>
            <input
              name="paid"
              aria-label={t("Total repaid")}
              type="number"
              min="0"
              step="0.01"
              max={r.data.amount! / 100}
              defaultValue={r.data.paid! / 100}
              required
            />
            <button className={soft}>{t("Refresh")}</button>
          </form>
        </article>
      ))}
      <form
        className="j-inline"
        onSubmit={(e) => {
          const { fields, reset } = form(e);
          save(
            "debt",
            { ...fields, paid: 0, amount: Math.round(+fields.amount * 100) },
            reset,
          );
        }}
      >
        <input name="title" required placeholder={t("Debt name")} />
        <input
          type="number"
          step="0.01"
          min="0.01"
          name="amount"
          required
          placeholder={t("Original amount")}
        />
        <button className={main}>{t("Add debt")}</button>
      </form>
      <small>
        {t("Repayments on this card do not change calendar transactions.")}
      </small>
    </Card>
  );
}
export function FinanceMonth({ s, pick, money }: Props) {
  const start = s.date.slice(0, 7) + "-01";
  const offset = (new Date(start + "T12:00Z").getUTCDay() + 6) % 7;
  return (
    <Card>
      <CardHead title={t("Finance calendar")} />
      <div className="j-grid month-money">
        {t("Mon Tue Wed Thu Fri Sat Sun").split(" ").map((k) => (
          <small key={k}>{k}</small>
        ))}
        {Array.from({ length: 42 }, (_, i) => {
          const d = shift(start, i - offset);
          if (d.slice(0, 7) !== start.slice(0, 7)) return <span key={d} />;
          const items = s.rows.filter(
            (r) =>
              r.date === d && r.kind === "money" && r.data.type !== "transfer",
          );
          const value = items.reduce(
            (a, r) => a + r.data.amount! * (r.data.type === "income" ? 1 : -1),
            0,
          );
          return (
            <button
              key={d}
              className={value > 0 ? "gain" : value < 0 ? "loss" : ""}
              aria-pressed={s.date === d}
              onClick={() => pick(d)}
              title={items.length ? money(value) : t("No transactions")}
            >
              {Number(d.slice(-2))}
              <small>
                {items.length ? (value > 0 ? "+" : value < 0 ? "−" : "=") : ""}
              </small>
            </button>
          );
        })}
      </div>
      <p>
        {t("Day balance ·")}{" "}
        {money(
          s.rows
            .filter((r) => r.kind === "money" && r.date === s.date)
            .reduce(
              (n, r) =>
                n +
                (r.data.type === "transfer"
                  ? 0
                  : r.data.amount! * (r.data.type === "income" ? 1 : -1)),
              0,
            ),
        )}
      </p>
    </Card>
  );
}

export function SleepCard({ s, pick }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => shift(s.date, i - 6)),
    history = days.map(
      (d) => s.rows.find((r) => r.date === d && r.kind === "health")?.sleep,
    );
  const known = history.filter((x) => x != null);
  return (
    <Card>
      <CardHead
        title={t("Weekly sleep")}
        aside={
          (""+t("Average ·")+" ") +
          formatDuration(
            known.length
              ? Math.round(
                  known.reduce((a, x) => a + x.durationMinutes, 0) /
                    known.length,
                )
              : null,
          )
        }
      />
      <div className="sleep-bars">
        {days.map((d, i) => (
          <button
            aria-label={d + " " + formatDuration(history[i]?.durationMinutes)}
            onClick={() => pick(d)}
            key={d}
          >
            <span>{formatDuration(history[i]?.durationMinutes)}</span>
            <i
              style={{
                height: Math.max(
                  2,
                  Math.round(
                    ((history[i]?.durationMinutes ?? 0) /
                      Math.max(600, ...known.map((x) => x.durationMinutes))) *
                      110,
                  ),
                ),
              }}
            />
            <small>{formatDateShort(d)}</small>
          </button>
        ))}
      </div>
      <div className="j-row">
        <button className={soft} onClick={() => pick(shift(s.date, -7))}>
          {t("← Week")}
        </button>
        <button className={soft} onClick={() => pick(s.today)}>
          {t("Today")}
        </button>
        <button className={soft} onClick={() => pick(shift(s.date, 7))}>
          {t("Week →")}
        </button>
      </div>
    </Card>
  );
}
export function WorkoutLibrary({ s, save, remove }: Props) {
  const [playing, play] = useState(false);
  const videos = s.rows.filter((r) => r.kind === "video");
  const playlist = videos.map((r) => ({
    id: String(r.id),
    title: r.data.title!,
    coach: t("My playlist"),
    videoId: r.data.videoId!,
    seconds: null,
    cue: t("Pause and come back to this point at any time."),
  }));
  const [issue, error] = useState("");
  return (
    <>
      {playing && playlist.length > 0 && (
        <>
          <button className={soft} onClick={() => play(false)}>
            {t("Close player")}
          </button>
          <GuidedWorkoutPage
            state={{
              prefix: "diary." + s.owner + ".",
              guidedPending: false,
              overview: { playlist, writable: true },
              finishGuided: (session, id) =>
                save("exercise", {
                  session,
                  title: playlist.find((x) => x.id === id)!.title,
                }),
            }}
          />
        </>
      )}
      <Card>
        <CardHead
          title={t("Video workout")}
          aside={
            videos.length > 0 && !playing ? (
              <button className={main} onClick={() => play(true)}>
                {t("Start workout")}
              </button>
            ) : null
          }
        />
        {!videos.length && (
          <p>
            {t("Add your first video. The YouTube player loads when you start.")}
          </p>
        )}
        {videos.map((v) => (
          <div key={v.id} className="j-line">
            <span>{v.data.title}</span>
            {!playing && remove(v)}
          </div>
        ))}
        <form
          className="j-form"
          onSubmit={(e) => {
            const { fields, reset } = form(e);
            let id = fields.link.trim();
            try {
              const url = new URL(id);
              id =
                url.hostname === "youtu.be"
                  ? url.pathname.slice(1)
                  : /^(www\.|m\.)?youtube\.com$/.test(url.hostname)
                    ? url.searchParams.get("v") ||
                      url.pathname.split("/").at(-1) ||
                      ""
                    : "";
            } catch {}
            if (!/^[\w-]{11}$/.test(id)) {
              error(t("Enter a YouTube link or video ID."));
              return;
            }
            error("");
            save("video", { title: fields.title, videoId: id }, reset);
          }}
        >
          <input required name="title" placeholder={t("Workout name")} />
          <input required name="link" placeholder={t("YouTube link")} />
          {issue && <p role="alert">{issue}</p>}
          <button className={soft}>{t("Add video")}</button>
        </form>
      </Card>
      <Card>
        <CardHead title={t("Daily workouts")} />
        <form
          className="j-inline"
          onSubmit={(e) => {
            const { fields, reset } = form(e);
            save(
              "exercise",
              { title: fields.title, session: crypto.randomUUID() },
              reset,
            );
          }}
        >
          <input
            required
            name="title"
            placeholder={t("Exercise, sets and reps")}
          />
          <button className={main}>{t("Log workout")}</button>
        </form>
        {s.rows
          .filter((r) => r.kind === "exercise" && r.date === s.date)
          .map((r) => (
            <div className="j-line" key={r.id}>
              <span>{r.data.title}</span>
              {remove(r)}
            </div>
          ))}
      </Card>
    </>
  );
}
export function Dictionary({ s, save, remove }: Props) {
  const words = s.rows.filter((r) => r.kind === "word");
  const [index, setIndex] = useState(0),
    [visible, reveal] = useState(false);
  const word = words[index % words.length];
  return (
    <div className="j-two">
      <Card>
        <CardHead title={t("Vocabulary")} aside={words.length + (" "+t("words")+"")} />
        <form
          className="j-form"
          onSubmit={(e) => {
            const { fields, reset } = form(e);
            save("word", { ...fields, done: false }, reset);
          }}
        >
          <input name="title" placeholder={t("Word or phrase")} required />
          <input name="translation" placeholder={t("Translation")} required />
          <button className={main}>{t("Add word")}</button>
        </form>
        {words.map((w) => (
          <div className="j-line" key={w.id}>
            <span>
              {w.data.done ? "✓ " : ""}
              {w.data.title} · {w.data.translation}
            </span>
            {remove(w)}
          </div>
        ))}
      </Card>
      <Card>
        <CardHead
          title={t("Practice")}
          aside={
            (""+t("Learned")+" ") +
            words.filter((r) => r.data.done).length +
            " / " +
            words.length
          }
        />
        {word ? (
          <>
            <h2>{word.data.title}</h2>
            <p>{visible ? word.data.translation : t("Recall the translation")}</p>
            <div className="j-row">
              <button className={soft} onClick={() => reveal(!visible)}>
                {visible ? t("Hide") : t("Show answer")}
              </button>
              <button
                className={main}
                onClick={() =>
                  save(
                    "word",
                    {
                      id: word.id,
                      ...word.data,
                      date: word.date,
                      done: !word.data.done,
                    },
                    () => {
                      reveal(false);
                      setIndex(index + 1);
                    },
                  )
                }
              >
                {word.data.done ? t("Still learning") : t("I know it")}
              </button>
              <button
                className={soft}
                onClick={() => {
                  setIndex(index + 1);
                  reveal(false);
                }}
              >
                {t("Next")}
              </button>
            </div>
          </>
        ) : (
          <p>{t("Your vocabulary flashcards will appear here.")}</p>
        )}
        <p>
          {t("Song lessons this month ·")}{" "}
          {
            s.rows.filter(
              (r) => r.kind === "song" && r.date.startsWith(s.date.slice(0, 7)),
            ).length
          }
        </p>
      </Card>
    </div>
  );
}
export function Chronicle({ s, pick }: Props) {
  const records = s.rows.filter(
    (r) =>
      r.date.startsWith(s.date.slice(0, 7)) &&
      [
        "entry",
        "stage",
        "health",
        "exercise",
        "song",
        "timer",
        "meal",
      ].includes(r.kind),
  );
  const days = Array.from(new Set(records.map((x) => x.date))).reverse();
  return (
    <Card>
      <CardHead title={t("Journal history")} aside={days.length + (" "+t("days")+"")} />
      {!days.length && <p>{t("This month’s entries and milestones will appear here.")}</p>}
      {days.map((date) => (
        <details key={date}>
          <summary>{formatDateShort(date)}</summary>
          {records
            .filter((x) => x.date === date)
            .map((r) => {
              const a = r.data;
              return (
                <p key={r.id}>
                  {a.stage
                    ? stages[a.stage].title + " · " + formatTime(a.at)
                    : r.kind === "timer"
                      ? (""+t("PC time ·")+" ") + a.seconds + (" "+t("s")+"")
                      : r.kind === "health"
                        ? [
                            a.steps != null ? a.steps + (" "+t("steps taken")+"") : "",
                            a.meals,
                            a.workout,
                            formatDuration(r.sleep?.durationMinutes),
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : [
                            a.title,
                            a.notes,
                            a.morning,
                            a.mood,
                            a.evening,
                            a.result,
                            a.nextStep,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                </p>
              );
            })}
          <button className={soft} onClick={() => pick(date)}>
            {t("Open day")}
          </button>
        </details>
      ))}
    </Card>
  );
}
