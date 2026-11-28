import type { Task, Weekday } from "../entities";

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const date = fromIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** A tarefa acontece nesse dia? */
export function occursOn(task: Task, iso: string): boolean {
  const r = task.recurrence;
  switch (r.kind) {
    case "uma_vez":
      return r.date === iso;
    case "diaria":
      return true;
    case "semanal":
      return r.weekdays.includes(fromIsoDate(iso).getDay() as Weekday);
  }
}
