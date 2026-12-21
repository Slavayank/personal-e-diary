import { t } from "./i18n";
import type { ActivityHistory } from "./types";
export async function request<T>(
  path: string,
  body?: unknown,
  method = body ? "POST" : "GET",
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/v1/" + path, {
    method,
    signal,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-CSRF-TOKEN": document.querySelector<HTMLMetaElement>(
        "meta[name=csrf-token]",
      )!.content,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401 || response.status === 419)
    location.assign("/login");
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      response.status >= 500
        ? t("Server error. Check your connection.")
        : data?.message || t("Could not save changes"),
    );
  return data as T;
}
export const getActivity = (end: string, length: number, signal: AbortSignal) =>
  request<ActivityHistory>(
    "tracker?end=" + end + "&length=" + length,
    undefined,
    "GET",
    signal,
  );
