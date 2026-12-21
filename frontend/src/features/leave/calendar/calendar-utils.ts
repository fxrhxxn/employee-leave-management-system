import { Assignment } from "./calendar.types";
export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const dateLabel = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(day + "T00:00:00Z"),
  );
export function selectedSummary(values: string[]) {
  const dates = [...new Set(values)].sort();
  if (!dates.length) return "No dates selected";
  if (dates.length === 1)
    return (
      "Selected date: " +
      dateLabel(dates[0], { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    );
  const consecutive = dates.every(
    (d, i) => i === 0 || Date.parse(d) - Date.parse(dates[i - 1]) === 86400000,
  );
  return (
    "Selected dates: " +
    (consecutive
      ? dateLabel(dates[0], { day: "numeric", month: "long", year: "numeric" }) +
        " ? " +
        dateLabel(dates[dates.length - 1], { day: "numeric", month: "long", year: "numeric" })
      : dates
          .map((d) => dateLabel(d, { day: "numeric", month: "short", year: "numeric" }))
          .join(", ")) +
    " (" +
    dates.length +
    " calendar dates)"
  );
}
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const compare = (a: string, b: string) => {
  const x = Array.from(a),
    y = Array.from(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d) return d;
  }
  return x.length - y.length;
};
export function group(items: Assignment[]) {
  const groups: Assignment[][] = [];
  for (const item of [...items].sort(
    (a, b) =>
      compare(a.category, b.category) ||
      compare(a.explanation, b.explanation) ||
      compare(a.date, b.date) ||
      compare(a.duration, b.duration),
  )) {
    const g = groups.find(
      (g) =>
        g[0].category === item.category &&
        g[0].explanation === item.explanation &&
        shift(g[g.length - 1].date, 1) === item.date,
    );
    if (g) g.push(item);
    else groups.push([item]);
  }
  return groups;
}
