import { t, locale, language, mealName } from "./i18n";
import { useFocusTimer } from "./components/FocusTimer";
import {
  FocusDeck,
  Flow,
  World,
  Rewards,
  Agenda,
  Blog,
  Debts,
  FinanceMonth,
  WorkoutLibrary,
  Dictionary,
  SleepCard,
  Chronicle,
} from "./pages/TemplatePages";
import { useState, useEffect, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { Icon, type IconName } from "./components/Icon";
import { Card, CardHead, PageHeader } from "./components/ui";
import { Ring } from "./components/Ring";
import { TrackerPage } from "./pages/TrackerPage";
import {
  formatDateLong,
  formatDateShort,
  formatMonth,
  formatDuration,
  formatDateTime,
  greeting,
  plural,
  APP_TIMEZONE,
} from "./lib/format";
import { shiftActivityDate as shift, activityDuration } from "./lib/activity";
import { request } from "./api";
import songs from "../english/songs/catalog.json";
import "../css/tracker.css";
import "../css/journal.css";

export type Item = {
  id: number;
  date: string;
  kind: string;
  source: string;
  data: {
    period?: string;
    status?: string;
    stage?: import("./types").DiaryStage;
    at?: string;
    videoId?: string;
    paid?: number;
    target?: number;
    translation?: string;
    result?: string;
    nextStep?: string;
    energy?: number;
    feeling?: number;
    title?: string;
    time?: string;
    done?: boolean;
    morning?: string;
    evening?: string;
    mood?: string;
    steps?: number;
    bed?: string;
    wake?: string;
    meals?: string;
    workout?: string;
    amount?: number;
    type?: string;
    label?: string;
    seconds?: number;
    notes?: string;
  };
  sleep?: { index: number | null; durationMinutes: number };
};
type Recipe = {
  title: string;
  ingredients: string[];
  steps: string[];
  minutes: number;
};
export type State = {
  owner: number;
  summary: Record<string, number>;
  world: import("./magic-world/MagicWorld").WorldHealth | null;
  today: string;
  date: string;
  rows: Item[];
  points: Record<string, number>;
  device: boolean;
  widget: boolean;
  timer: number | null;
  sources: string[];
  sync: Record<string, string>;
  recipes: Record<string, Recipe[]>;
  prefs: {
    locale: "en" | "ru";
    name: string;
    title: string;
    goal: number;
    currency: string;
    game: boolean;
    english: boolean;
    taskPoints: number;
    stepPoints: number;
    entryPoints: number;
  };
};
const pages: Record<string, [string, IconName]> = {
  home: [t("Home"), "home"],
  calendar: [t("Calendar"), "calendar"],
  diary: [t("Journal"), "book"],
  health: [t("Health"), "heart"],
  finance: [t("Finances"), "wallet"],
  tracker: [t("PC time"), "tracker"],
  blog: [t("Blog & content"), "pen"],
  workouts: [t("Workouts"), "flame"],
  english: [t("English"), "music"],
  settings: [t("Settings"), "settings"],
};
const primary = "button button--primary",
  soft = "button button--soft";
const weekday = (date: string) =>
  (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7;
const fields = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<
    string,
    string
  >;
};
function Clock({ from }: { from: number }) {
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <strong>{activityDuration(Math.max(0, now - from * 1000))}</strong>;
}
function App() {
  const focus = useFocusTimer(Number(document.documentElement.dataset.owner));
  const [state, set] = useState<State>(),
    [page, go] = useState(location.hash.slice(1) || "home"),
    [selected, select] = useState(""),
    [view, change] = useState(t("Month")),
    [message, show] = useState(""),
    [busy, lock] = useState(false),
    [key, setKey] = useState(""),
    [scope, setScope] = useState(""),
    [answer, reply] = useState(""),
    [edit, setEdit] = useState<Item>();
  const load = (date: string, signal?: AbortSignal) =>
    request<State>(
      "state" + (date ? "?date=" + date : ""),
      undefined,
      "GET",
      signal,
    ).then((s) => {
      set(s);
      document.title = s.prefs.title;
    });
  useEffect(() => {
    const c = new AbortController();
    load(selected, c.signal).catch((e) => {
      if (!c.signal.aborted) show(e.message);
    });
    return () => c.abort();
  }, [selected]);
  useEffect(() => {
    function navigate() {
      go(location.hash.slice(1) || "home");
      setKey("");
      setEdit(undefined);
      show("");
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => show(""), 5500);
    return () => clearTimeout(id);
  }, [message]);
  if (!state)
    return (
      <div className="wait">
        {message || t("Opening your diary…")}{" "}
        <button onClick={() => location.reload()}>{t("Refresh")}</button>
      </div>
    );
  const s = state,
    { date, today, rows, prefs: p } = s,
    month = date.slice(0, 7),
    first = month + "-01";
  const current =
    Object.hasOwn(pages, page) && (page !== "english" || p.english)
      ? page
      : "home";
  const at = (kind: string, d = date) =>
    rows.filter((r) => r.kind === kind && r.date === d);
  const entry = at("entry")[0]?.data,
    health = at("health")[0],
    tasks = at("task").sort((a, b) =>
      (a.data.time || "99").localeCompare(b.data.time || "99"),
    );
  const money = (n: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: p.currency,
    }).format(n / 100);
  const total = (type: string, prefix = month) =>
    rows
      .filter(
        (r) =>
          r.kind === "money" &&
          r.date.startsWith(prefix) &&
          r.data.type === type,
      )
      .reduce((n, r) => n + (r.data.amount || 0), 0);
  const week = Array.from({ length: 7 }, (_, i) => shift(date, i - 6));
  const seconds = (dates: string[]) =>
    rows.reduce(
      (n, r) =>
        n +
        (r.kind === "timer" && dates.includes(r.date)
          ? r.data.seconds || 0
          : 0),
      0,
    );
  async function send(
    path: string,
    data?: unknown,
    method = "POST",
    after?: () => void,
  ) {
    if (busy) return false;
    lock(true);
    try {
      const result = await request<{
        token?: string;
        answer?: string;
        count?: number;
      }>(path, data, method);
      if (path === "device") setKey(result.token || "");
      if (result.answer) reply(result.answer);
      if (
        path === "settings" &&
        (data as { locale: string }).locale !== language
      ) {
        location.reload();
        return true;
      }
      await load(date);
      after?.();
      show(
        result.count !== undefined
          ? "" + t("Records imported ·") + " " + result.count
          : t("Done"),
      );
      return true;
    } catch (e) {
      show((e as Error).message);
      return false;
    } finally {
      lock(false);
    }
  }
  const save = (kind: string, data: object, after?: () => void) =>
    send("record", { kind, date, ...data }, "POST", after);
  function remove(r: Item) {
    return r.source === "local" ? (
      <button
        className="del"
        type="button"
        aria-label={t("Delete")}
        onClick={() =>
          confirm(t("Delete this entry?")) &&
          send("record/" + r.id, undefined, "DELETE", () => setEdit(undefined))
        }
      >
        <Icon name="close" size={17} />
      </button>
    ) : (
      <small>{r.source}</small>
    );
  }
  function pick(d: string) {
    if (busy) return;
    if (!d) {
      if (selected) select("");
      else load("").catch((e) => show(e.message));
      return;
    }
    select(d);
    setEdit(undefined);
  }
  const moveMonth = (n: number) =>
    new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + n, 1))
      .toISOString()
      .slice(0, 10);
  function grid(mode: string) {
    const start =
      mode === t("Week")
        ? shift(date, -weekday(date))
        : shift(first, -weekday(first));
    return (
      <Card className="j-calendar">
        <div className="j-row">
          <button
            aria-label={t("Back")}
            onClick={() =>
              pick(mode === t("Week") ? shift(date, -7) : moveMonth(-1))
            }
          >
            <Icon name="chevron-left" />
          </button>
          <b>{formatMonth(month)}</b>
          <button
            aria-label={t("Forward")}
            onClick={() =>
              pick(mode === t("Week") ? shift(date, 7) : moveMonth(1))
            }
          >
            <Icon name="chevron-right" />
          </button>
        </div>
        <div className="j-grid">
          {t("Mon Tue Wed Thu Fri Sat Sun")
            .split(" ")
            .map((x) => (
              <small key={x}>{x}</small>
            ))}
          {Array.from({ length: mode === t("Week") ? 7 : 42 }, (_, i) =>
            shift(start, i),
          ).map((d) => (
            <button
              key={d}
              className={
                (d === date ? "chosen " : d === today ? "now " : "") +
                (d.startsWith(month) ? "" : "dim")
              }
              onClick={() => pick(d)}
              aria-label={d}
              aria-pressed={d === date}
            >
              {+d.slice(-2)}
              <small>
                {s.points[d]
                  ? "+" + s.points[d]
                  : rows.some((r) => r.date === d)
                    ? "•"
                    : " "}
              </small>
            </button>
          ))}
        </div>
      </Card>
    );
  }
  async function importHealth(file: File, form: HTMLFormElement) {
    try {
      if (file.size > 1000000) throw Error();
      const data = JSON.parse(await file.text());
      if (data.date !== date) {
        show(
          "" +
            t("Select the date in the file ·") +
            " " +
            (data.date || t("expected YYYY-MM-DD")),
        );
        return;
      }
      if (!Number.isInteger(data.steps) && !data.bed && !data.wake)
        throw Error();
      for (const name of ["steps", "bed", "wake"]) {
        const input = form.elements.namedItem(name) as HTMLInputElement;
        if (data[name] != null && !input.value)
          input.value = String(data[name]);
      }
      show(t("Check the values and select “Save metrics”"));
    } catch {
      show(t("Could not read JSON. See the example in README.md."));
    }
  }
  const moduleProps = { s, save, remove, money, pick };
  const debts = rows.filter((r) => r.kind === "debt");
  const pending = tasks.filter((t) => !t.data.done).length;
  const taskList = (
    <Card>
      <CardHead
        title={t("Tasks")}
        aside={tasks.filter((r) => r.data.done).length + " / " + tasks.length}
      />
      <form
        className="j-inline"
        onSubmit={(e) => {
          const form = e.currentTarget;
          save("task", { ...fields(e), done: false }, () => form.reset());
        }}
      >
        <input
          required
          name="title"
          placeholder={t("New task")}
          aria-label={t("New task")}
          maxLength={250}
        />
        <input type="time" name="time" aria-label={t("Time")} />
        <button className={primary} aria-label={t("Add")}>
          <Icon name="plus" />
        </button>
      </form>
      {tasks.map((r) => (
        <div key={r.id} className="j-line">
          {r.source === "local" && (
            <input
              type="checkbox"
              aria-label={t("Done")}
              checked={r.data.done}
              onChange={() =>
                save("task", { ...r.data, id: r.id, done: !r.data.done })
              }
            />
          )}
          <span
            style={{ textDecoration: r.data.done ? "line-through" : "none" }}
          >
            {r.data.time} {r.data.title}
          </span>
          {r.source === "local" && (
            <input
              className="j-date"
              type="date"
              aria-label={t("Reschedule")}
              value={date}
              onChange={(e) =>
                e.target.value &&
                save("task", { ...r.data, id: r.id, date: e.target.value })
              }
            />
          )}
          {remove(r)}
        </div>
      ))}
      {!tasks.length && (
        <p className="muted">{t("No tasks for this day yet.")}</p>
      )}
    </Card>
  );
  const title =
    current === "home"
      ? date === today
        ? greeting() + ", " + p.name
        : formatDateLong(date)
      : pages[current][0];
  return (
    <div className="j-shell" aria-busy={busy}>
      <aside className="j-side">
        <a className="j-logo" href="#home">
          ✦ {p.title}
        </a>
        <nav aria-label={t("Diary sections")}>
          {Object.entries(pages)
            .filter(([k]) => k !== "english" || p.english)
            .map(([k, [name, icon]]) => (
              <a
                key={k}
                href={"#" + k}
                aria-current={current === k ? "page" : undefined}
              >
                <Icon name={icon} size={20} />
                {name}
              </a>
            ))}
          <button form="logout">
            <Icon name="logout" size={20} />
            {t("Sign out")}
          </button>
        </nav>
      </aside>
      <main className="j-body" key={current + date}>
        <PageHeader
          title={title}
          kicker={formatDateLong(date)}
          aside={
            current !== "settings" && (
              <div className="j-row">
                <button
                  aria-label={t("Previous day")}
                  onClick={() => pick(shift(date, -1))}
                >
                  ‹
                </button>
                <input
                  type="date"
                  value={date}
                  aria-label={t("Choose date")}
                  onChange={(e) => e.target.value && pick(e.target.value)}
                />
                <button
                  aria-label={t("Next day")}
                  onClick={() => pick(shift(date, 1))}
                >
                  ›
                </button>
                <button className={soft} onClick={() => pick(today)}>
                  {t("Today")}
                </button>
              </div>
            )
          }
        />
        {current === "home" && (
          <>
            {p.game ? (
              <World {...moduleProps} />
            ) : (
              <div className="j-hero">
                <div>
                  <span className="card-title">
                    {p.game ? t("Daily points") : t("Daily plan")}
                  </span>
                  <h2>
                    {p.game
                      ? (s.points[date] || 0) + (" " + t("pts") + "")
                      : pending
                        ? pending +
                          " " +
                          plural(pending, [
                            t("task"),
                            t("tasks"),
                            t("tasks total"),
                          ]) +
                          (" " + t("for the day") + "")
                        : tasks.length
                          ? t("All done")
                          : t("Your day is open")}
                  </h2>
                  <a className={primary} href="#diary">
                    {entry ? t("Open entry") : t("Write a note")}
                  </a>
                </div>
              </div>
            )}
            <div className="j-stats">
              <a href="#health">
                <Ring fraction={(health?.data.steps || 0) / p.goal} size={36} />
                <span>
                  {t("Steps")}
                  <b>{health?.data.steps ?? "—"}</b>
                </span>
              </a>
              <a href="#health">
                {t("Sleep")}
                <b>{formatDuration(health?.sleep?.durationMinutes)}</b>
              </a>
              <a href="#finance">
                {t("Daily spending")}
                <b>
                  {at("money").length ? money(total("expense", date)) : "—"}
                </b>
              </a>
              <a href="#tracker">
                {t("Daily timer")}
                <b>{activityDuration(seconds([date]) * 1000)}</b>
              </a>
            </div>
            <Flow {...moduleProps} />
          </>
        )}
        <div
          className="j-two"
          hidden={current !== "home" && current !== "calendar"}
          style={{
            display:
              current === "home"
                ? ""
                : current === "calendar"
                  ? "block"
                  : "none",
          }}
        >
          <FocusDeck
            timer={focus}
            s={s}
            active={current === "home" || current === "calendar"}
          >
            {taskList}
          </FocusDeck>
          {current === "home" && grid(t("Month"))}
        </div>
        {current === "home" && (
          <div className="j-stats">
            <a href="#finance">
              {t("Debt")}
              <b>
                {debts.length
                  ? money(
                      debts.reduce(
                        (n, r) => n + r.data.amount! - r.data.paid!,
                        0,
                      ),
                    )
                  : "—"}
              </b>
            </a>
            <a href="#workouts">
              {t("Workouts")}
              <b>
                {at("exercise").length || (health?.data.workout && 1) || "—"}
              </b>
            </a>
            <a href="#blog">
              {t("Posts")}
              <b>
                {at("post").filter((r) => r.data.status === "done").length ||
                  "—"}
              </b>
            </a>
            <a href="#diary">
              {t("Energy")}
              <b>{entry?.energy ? entry.energy + " / 5" : "—"}</b>
            </a>
          </div>
        )}
        {current === "home" && p.game && <Rewards {...moduleProps} />}
        {current === "home" && (
          <div className="j-two">
            <Card>
              <CardHead title={t("Video workout")} />
              <p>
                {rows.find((r) => r.kind === "video")?.data.title ||
                  t("Build your workout playlist")}
              </p>
              <a href="#workouts" className={soft}>
                {t("Go to workouts")}
              </a>
            </Card>
            <Card>
              <CardHead title={t("Blog & content")} />
              <p>
                {t("In progress ·")}{" "}
                {
                  rows.filter(
                    (r) => r.kind === "post" && r.data.status === "work",
                  ).length
                }
              </p>
              <a href="#blog" className={soft}>
                {t("Idea board")}
              </a>
            </Card>
          </div>
        )}
        {current === "blog" && <Blog {...moduleProps} />}
        {current === "workouts" && <WorkoutLibrary {...moduleProps} />}
        {current === "calendar" && (
          <>
            <div className="j-row">
              {[t("Day"), t("Week"), t("Month")].map((x) => (
                <button
                  className={x === view ? primary : soft}
                  key={x}
                  onClick={() => change(x)}
                >
                  {x}
                </button>
              ))}
              <a href="#diary" className={soft}>
                {t("View entry")}
              </a>
            </div>
            {view !== t("Day") && grid(view)}
            <Agenda {...moduleProps} />
          </>
        )}
        {current === "diary" && <Flow {...moduleProps} />}
        {current === "diary" && (
          <div className="j-two">
            <Card>
              <CardHead
                title={t("Daily entry")}
                aside={at("entry")[0] && remove(at("entry")[0])}
              />
              <form
                className="j-form"
                key={at("entry")[0]?.id || 0}
                onSubmit={(e) => save("entry", fields(e))}
              >
                <label>
                  {t("Morning · top priority")}
                  <textarea
                    name="morning"
                    rows={5}
                    defaultValue={entry?.morning || ""}
                    placeholder={t("What matters today?")}
                  />
                </label>
                <label>
                  {t("Mood")}
                  <input name="mood" defaultValue={entry?.mood || ""} />
                </label>
                <label>
                  {t("Evening")}
                  <textarea
                    rows={6}
                    name="evening"
                    defaultValue={entry?.evening || ""}
                    placeholder={t("What stood out today?")}
                  />
                </label>
                <div className="j-two">
                  {(["energy", "feeling"] as const).map((k, i) => (
                    <label key={k}>
                      {i ? t("Mood rating") : t("Energy")}
                      <select name={k} defaultValue={entry?.[k] ?? ""}>
                        <option value="">{t("Not set")}</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option value={n} key={n}>
                            {n} {t("out of 5")}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <label>
                  {t("What did you accomplish?")}
                  <textarea name="result" defaultValue={entry?.result || ""} />
                </label>
                <label>
                  {t("First step for tomorrow")}
                  <input name="nextStep" defaultValue={entry?.nextStep || ""} />
                </label>
                <button className={primary}>{t("Save entry")}</button>
              </form>
            </Card>
            <Card>
              <CardHead title={formatMonth(month)} />
              {rows
                .filter((r) => r.kind === "entry" && r.date.startsWith(month))
                .reverse()
                .map((r) => (
                  <button
                    className="j-note"
                    key={r.id}
                    onClick={() => pick(r.date)}
                  >
                    <b>
                      {formatDateShort(r.date)} · {r.data.mood}
                    </b>
                    <p>
                      {(r.data.morning || r.data.evening || "").slice(0, 110)}
                    </p>
                  </button>
                ))}
              {!rows.some(
                (r) => r.kind === "entry" && r.date.startsWith(month),
              ) && (
                <p className="muted">
                  {t("Your saved entries will appear here.")}
                </p>
              )}
            </Card>
          </div>
        )}
        {current === "diary" && <Chronicle {...moduleProps} />}
        {current === "health" && (
          <>
            <div className="j-two">
              <Card>
                <CardHead
                  title={t("Daily metrics")}
                  aside={health && remove(health)}
                />
                <form
                  key={health?.id || 0}
                  className="j-form"
                  onSubmit={(e) => save("health", fields(e))}
                >
                  <label>
                    {t("Steps · goal")} {p.goal}
                    <input
                      type="number"
                      name="steps"
                      min={0}
                      max={500000}
                      defaultValue={health?.data.steps ?? ""}
                    />
                  </label>
                  <div className="j-two">
                    <label>
                      {t("Fell asleep")}
                      <input
                        type="time"
                        name="bed"
                        defaultValue={health?.data.bed || ""}
                      />
                    </label>
                    <label>
                      {t("Woke up")}
                      <input
                        type="time"
                        name="wake"
                        defaultValue={health?.data.wake || ""}
                      />
                    </label>
                  </div>
                  <small>{t("Sleep is logged on the day you wake up.")}</small>
                  <label>
                    {t("Meals")}
                    <textarea
                      name="meals"
                      defaultValue={health?.data.meals || ""}
                    />
                  </label>
                  <label>
                    {t("Workouts")}
                    <textarea
                      name="workout"
                      defaultValue={health?.data.workout || ""}
                    />
                  </label>
                  <details>
                    <summary>{t("Import JSON")}</summary>
                    <small>
                      {t(
                        "Load the selected day's summary. Values already entered will stay in place.",
                      )}
                    </small>
                    <input
                      aria-label={t("JSON summary")}
                      type="file"
                      accept=".json"
                      onChange={(e) => {
                        const file = e.currentTarget.files?.[0];
                        if (file) importHealth(file, e.currentTarget.form!);
                        e.currentTarget.value = "";
                      }}
                    />
                  </details>
                  <button className={primary}>{t("Save metrics")}</button>
                </form>
              </Card>
              <Card>
                <CardHead title={t("Last 7 days")} />
                {week.map((day) => {
                  const record = at("health", day)[0];
                  return (
                    <button
                      key={day}
                      className="j-line"
                      onClick={() => pick(day)}
                    >
                      <b>{formatDateShort(day)}</b>
                      <span>
                        {record?.data.steps ?? "—"} {t("steps")}
                      </span>
                      {formatDuration(record?.sleep?.durationMinutes)}
                    </button>
                  );
                })}
                <p>
                  {t("Sleep index ·")} {health?.sleep?.index ?? "—"}
                </p>
                <small>
                  {t(
                    "Duration and regularity are compared once you have logged three previous nights with bed and wake times.",
                  )}
                </small>
              </Card>
            </div>
            <SleepCard {...moduleProps} />
            <Card>
              <CardHead title={t("Food log")} />
              <form
                className="j-inline"
                onSubmit={(e) => {
                  const ref = e.currentTarget;
                  save("meal", fields(e), () => ref.reset());
                }}
              >
                <select name="period" aria-label={t("Meal")}>
                  <option value="Breakfast">{t("Breakfast")}</option>
                  <option value="Lunch">{t("Lunch")}</option>
                  <option value="Dinner">{t("Dinner")}</option>
                  <option value="Snack">{t("Snack")}</option>
                </select>
                <input
                  name="title"
                  required
                  placeholder={t("What did you eat?")}
                />
                <button className={soft}>{t("Add dish")}</button>
              </form>
              {at("meal").map((r) => (
                <div key={r.id} className="j-line">
                  <b>{mealName(r.data.period)}</b>
                  <span>{r.data.title}</span>
                  {remove(r)}
                </div>
              ))}
            </Card>
            <Card>
              <CardHead title={t("Workouts")} />
              {at("exercise").map((r) => (
                <p key={r.id}>{r.data.title}</p>
              ))}
              <a href="#workouts" className={soft}>
                {t("Log a workout or open a video")}
              </a>
            </Card>
            <Card>
              <CardHead title={t("Meal ideas")} />
              {Object.entries(s.recipes).map(([meal, list], i) => (
                <details key={meal}>
                  <summary>
                    {[t("Breakfast"), t("Lunch"), t("Dinner")][i]} ·{" "}
                    {list[0].title}
                  </summary>
                  {list.map((r) => (
                    <article key={r.title}>
                      <b>
                        {r.title} · {r.minutes} {t("min")}
                      </b>
                      <p>{r.ingredients.join(", ")}</p>
                      <p>{r.steps.join(" ")}</p>
                    </article>
                  ))}
                </details>
              ))}
            </Card>
          </>
        )}
        {current === "finance" && (
          <>
            <div className="j-stats">
              {[
                [t("Income"), total("income")],
                [t("Expenses"), total("expense")],
                [t("Balance"), total("income") - total("expense")],
                [t("Transfers"), total("transfer")],
              ].map(([name, value]) => (
                <div key={name}>
                  {name} · {formatMonth(month)}
                  <b>{money(Number(value))}</b>
                </div>
              ))}
            </div>
            <div className="j-two">
              <Card>
                <CardHead
                  title={edit ? t("Edit transaction") : t("New transaction")}
                />
                <form
                  className="j-form"
                  key={edit?.id || 0}
                  onSubmit={(e) => {
                    const form = e.currentTarget;
                    const data = fields(e);
                    save(
                      "money",
                      {
                        ...data,
                        id: edit?.id,
                        amount: Math.round(Number(data.amount) * 100),
                      },
                      () => {
                        form.reset();
                        setEdit(undefined);
                      },
                    );
                  }}
                >
                  <label>
                    {t("Type")}
                    <select
                      name="type"
                      defaultValue={edit?.data.type || "expense"}
                    >
                      <option value="expense">{t("Expense")}</option>
                      <option value="income">{t("Income received")}</option>
                      <option value="transfer">{t("Transfer")}</option>
                    </select>
                  </label>
                  <label>
                    {t("Amount ·")} {p.currency}
                    <input
                      name="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      defaultValue={
                        edit?.data.amount ? edit.data.amount / 100 : ""
                      }
                    />
                  </label>
                  <label>
                    {t("Category or description")}
                    <input
                      required
                      name="label"
                      defaultValue={edit?.data.label || ""}
                    />
                  </label>
                  <button className={primary}>{t("Save transaction")}</button>
                  {edit && (
                    <button type="button" onClick={() => setEdit(undefined)}>
                      {t("Cancel")}
                    </button>
                  )}
                </form>
              </Card>
              <Card>
                <CardHead title={t("Monthly transactions")} />
                {rows
                  .filter((r) => r.kind === "money" && r.date.startsWith(month))
                  .reverse()
                  .map((r) => (
                    <div className="j-line" key={r.id}>
                      <button onClick={() => pick(r.date)}>
                        {formatDateShort(r.date)}
                      </button>
                      <span>{r.data.label}</span>
                      <b>
                        {r.data.type === "income"
                          ? "+"
                          : r.data.type === "expense"
                            ? "−"
                            : "↔"}
                        {money(r.data.amount!)}
                      </b>
                      {r.source === "local" && (
                        <button
                          aria-label={t("Edit")}
                          onClick={() => {
                            pick(r.date);
                            setEdit(r);
                          }}
                        >
                          <Icon name="pen" size={16} />
                        </button>
                      )}
                      {remove(r)}
                    </div>
                  ))}
                {!rows.some(
                  (r) => r.kind === "money" && r.date.startsWith(month),
                ) && <p>{t("No transactions this month.")}</p>}
              </Card>
            </div>
          </>
        )}
        {current === "finance" && (
          <div className="j-two">
            <FinanceMonth {...moduleProps} />
            <Debts {...moduleProps} />
          </div>
        )}
        {current === "tracker" && (
          <>
            <Card>
              <CardHead
                title={t("Manual timer")}
                aside={s.timer ? <Clock from={s.timer} /> : null}
              />
              <div className="j-row">
                <button
                  className={primary}
                  onClick={() =>
                    send("timer", { action: s.timer ? "stop" : "start" })
                  }
                >
                  {s.timer ? t("Stop and save") : t("Start timer")}
                </button>
                {s.timer && (
                  <button onClick={() => send("timer", { action: "cancel" })}>
                    {t("Discard session")}
                  </button>
                )}
              </div>
              <p>
                {formatDateShort(date)} ·{" "}
                {activityDuration(seconds([date]) * 1000)}　{" "}
                {t("Last 7 days ·")} {activityDuration(seconds(week) * 1000)}
              </p>
              {at("timer").map((r) => (
                <div className="j-line" key={r.id}>
                  {activityDuration(r.data.seconds! * 1000)}
                  {remove(r)}
                </div>
              ))}
              <small>
                {t(
                  "The timer runs on the server even when you close this tab. Automatic PC reports for the selected period appear separately below.",
                )}
              </small>
            </Card>
            <TrackerPage today={today} />
          </>
        )}
        {current === "english" && (
          <>
            <Card>
              <CardHead title={t("English · five songs")} />
              {songs.map((song) => (
                <details key={song.videoId}>
                  <summary>
                    {song.title} · {song.artist}
                  </summary>
                  <a
                    className={soft}
                    target="_blank"
                    rel="noreferrer"
                    href={"https://www.youtube.com/watch?v=" + song.videoId}
                  >
                    {t("Open on YouTube ↗")}
                  </a>
                  <form
                    className="j-form"
                    onSubmit={(e) => {
                      const form = e.currentTarget;
                      save("song", { title: song.title, ...fields(e) }, () =>
                        form.reset(),
                      );
                    }}
                  >
                    <label>
                      {t("New words and phrases")}
                      <textarea name="notes" required />
                    </label>
                    <button className={primary}>{t("Finish lesson")}</button>
                  </form>
                </details>
              ))}
            </Card>
            <Card>
              <CardHead title={t("Daily lessons")} />
              {at("song").map((r) => (
                <div className="j-line" key={r.id}>
                  <b>{r.data.title}</b>
                  <span>{r.data.notes}</span>
                  {remove(r)}
                </div>
              ))}
            </Card>
          </>
        )}
        {current === "english" && <Dictionary {...moduleProps} />}
        {current === "settings" && (
          <div className="j-two">
            <Card>
              <CardHead title={t("My profile")} />
              <form
                className="j-form"
                onSubmit={(e) => {
                  const f = fields(e);
                  send("settings", {
                    ...f,
                    game: !!f.game,
                    english: !!f.english,
                  });
                }}
              >
                <label>
                  {t("Interface language")}
                  <select name="locale" defaultValue={p.locale}>
                    <option value="en">English</option>
                    <option value="ru">Русский</option>
                  </select>
                </label>
                <label>
                  {t("Diary title")}
                  <input
                    name="title"
                    required
                    maxLength={60}
                    defaultValue={p.title}
                  />
                </label>
                <label>
                  {t("Preferred name")}
                  <input name="name" required defaultValue={p.name} />
                </label>
                <label>
                  {t("Currency")}
                  <select name="currency" defaultValue={p.currency}>
                    {"RUB USD EUR KZT GBP UAH BYN".split(" ").map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <small>
                  {t(
                    "You can change this before recording transactions. Diary time zone ·",
                  )}{" "}
                  {APP_TIMEZONE}
                </small>
                <label>
                  {t("Step goal")}
                  <input
                    name="goal"
                    type="number"
                    required
                    min={1}
                    max={200000}
                    defaultValue={p.goal}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="english"
                    defaultChecked={p.english}
                  />{" "}
                  {t("Learn English through songs")}
                </label>
                <label>
                  <input type="checkbox" name="game" defaultChecked={p.game} />{" "}
                  {t("Game points")}
                </label>
                <details>
                  <summary>{t("Set point values")}</summary>
                  {(["taskPoints", "entryPoints", "stepPoints"] as const).map(
                    (x, i) => (
                      <label key={x}>
                        {
                          [
                            t("Per completed task"),
                            t("Per journal entry"),
                            t("For meeting the step goal"),
                          ][i]
                        }
                        <input
                          type="number"
                          min={0}
                          max={100}
                          required
                          name={x}
                          defaultValue={p[x]}
                        />
                      </label>
                    ),
                  )}
                  <small>
                    {t(
                      "These rules apply to all dates. There are no automatic penalties.",
                    )}
                  </small>
                </details>
                <button className={primary}>{t("Save settings")}</button>
                <a href="/api/v1/export" className={soft}>
                  {t("Download JSON")}
                </a>
              </form>
            </Card>
            <div className="j-stack">
              <Card>
                <CardHead title={t("Data sources")} />
                <p>
                  {t(
                    "Set keys in the server’s .env file. Imports are read-only.",
                  )}
                </p>
                {["todoist", "tmon"].map((source) => (
                  <div className="j-note" key={source}>
                    <b>
                      {source === "todoist"
                        ? t("Todoist · active tasks with dates")
                        : "Tmon · " + formatMonth(month)}
                    </b>
                    <p>
                      {s.sync[source]
                        ? "" +
                          t("Updated") +
                          " " +
                          formatDateTime(s.sync[source])
                        : t("Not synced yet")}
                    </p>
                    {s.sources.includes(source) ? (
                      <button
                        className={soft}
                        onClick={() => send("sync", { source, month })}
                      >
                        {t("Refresh")}
                      </button>
                    ) : (
                      <small>{t("Not connected")}</small>
                    )}
                  </div>
                ))}
                <p>
                  Mistral ·{" "}
                  {s.sources.includes("mistral")
                    ? t("available on Home")
                    : t("not connected")}
                </p>
              </Card>
              <Card>
                <CardHead title={t("Windows widget")} />
                <p>{t("Diary address")}</p>
                <code>{location.origin}</code>
                <p>
                  {t(
                    "Install DiaryWidgetSetup.msi from desktop/windows. Open Settings in the system tray and enter the address and keys. Each key appears only once.",
                  )}
                </p>
                {(["summary", "activity"] as const).map((role) => {
                  const enabled = role === "summary" ? s.widget : s.device;
                  return (
                    <div className="j-note" key={role}>
                      <b>
                        {role === "summary"
                          ? t("Read summary")
                          : t("Write activity")}
                      </b>
                      <p>
                        {role === "summary"
                          ? t(
                              "Diary title, preferred name, sleep, steps, task count and day status.",
                            )
                          : t(
                              "Daily app time and optionally recognized websites.",
                            )}
                      </p>
                      <button
                        className={soft}
                        onClick={() => {
                          if (
                            enabled &&
                            !confirm(
                              t(
                                "Revoke this key? The connected app will lose access.",
                              ),
                            )
                          )
                            return;
                          setScope(role);
                          setKey("");
                          send("device", { scope: role, enable: !enabled });
                        }}
                      >
                        {enabled ? t("Revoke") : t("Create")}{" "}
                        {role === "summary"
                          ? t("summary key")
                          : t("activity key")}
                      </button>
                      {key && scope === role && (
                        <div>
                          <code>{key}</code>
                          <button onClick={() => setKey("")}>
                            {t("Hide key")}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </Card>
            </div>
          </div>
        )}
        {["home", "calendar", "english"].includes(current) &&
          s.sources.includes("mistral") && (
            <Card>
              <CardHead title={t("Ask Mistral")} />
              <form className="j-form" onSubmit={(e) => send("ask", fields(e))}>
                <label>
                  {t(
                    "Only this message will be sent to the provider. Charges may apply.",
                  )}
                  <textarea required name="message" maxLength={3000} />
                </label>
                <button className={primary}>{t("Send to Mistral")}</button>
              </form>
              <p>{answer}</p>
            </Card>
          )}
      </main>
      {message && (
        <div className="j-toast" role="status">
          {message}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
