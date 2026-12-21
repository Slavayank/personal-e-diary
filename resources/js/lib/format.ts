import { t, locale, language } from "../i18n";
export const APP_TIMEZONE =
  globalThis.document?.documentElement.dataset.timezone || "UTC";

const dateFromIso = (date: string): Date => new Date(`${date}T12:00:00Z`);

export const capitalize = (value: string): string =>
  value.length === 0 ? value : value.charAt(0).toUpperCase() + value.slice(1);

export const formatNumber = (value: number): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);

export const formatRub = (kopecks: number | null | undefined): string => {
  if (kopecks === null || kopecks === undefined) {
    return "—";
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
};

export const formatDuration = (minutes: number | null | undefined): string => {
  if (minutes === null || minutes === undefined || minutes <= 0) {
    return "—";
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} ${t("min")}`;
  }

  return rest === 0
    ? `${hours} ${t("h")}`
    : `${hours} ${t("h")} ${rest} ${t("min")}`;
};

export const formatMonth = (month: string): string => {
  const [year, monthIndex] = month.split("-").map(Number);
  const label = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthIndex - 1, 1)));

  return `${capitalize(label)} ${year}`;
};

export const formatDateLong = (date: string): string =>
  capitalize(
    new Intl.DateTimeFormat(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(dateFromIso(date)),
  );

export const formatDateShort = (date: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
    .format(dateFromIso(date))
    .replace(".", "");

export const formatTime = (iso: string | null | undefined): string => {
  if (!iso) {
    return "—";
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    timeZone: APP_TIMEZONE,
  }).format(parsed);
};

export const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) {
    return "—";
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    timeZone: APP_TIMEZONE,
  }).format(parsed);
};

export const plural = (
  count: number,
  forms: [string, string, string],
): string => {
  if (language === "en") return Math.abs(count) === 1 ? forms[0] : forms[1];
  const absolute = Math.abs(count) % 100;
  const last = absolute % 10;
  if (absolute > 10 && absolute < 20) {
    return forms[2];
  }
  if (last > 1 && last < 5) {
    return forms[1];
  }
  if (last === 1) {
    return forms[0];
  }

  return forms[2];
};

export const greeting = (date: Date = new Date()): string => {
  const hour = Number(
    new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: APP_TIMEZONE,
    }).format(date),
  );
  if (hour < 5) {
    return t("Good night");
  }
  if (hour < 12) {
    return t("Good morning");
  }
  if (hour < 18) {
    return t("Good afternoon");
  }

  return t("Good evening");
};
