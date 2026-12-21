import russian from "./locales/ru.json";
export const language =
  globalThis.document?.documentElement.lang === "ru" ? "ru" : "en";
export const locale = language === "ru" ? "ru-RU" : "en-US";
export function t(key: keyof typeof russian): string {
  return language === "ru" ? russian[key] : key;
}
export function mealName(value?: string) {
  const lookup = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
  const name = lookup.find((key) => key === value || russian[key] === value);
  return name ? t(name) : value;
}
