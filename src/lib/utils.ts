import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export const GOAL_COLORS: Record<string, string> = {
  "Weight Loss": "bg-rose-500/20 text-rose-400 border border-rose-500/30",
  "Muscle Building": "bg-orange-500/20 text-orange-400 border border-orange-500/30",
  "Endurance": "bg-blue-500/20 text-blue-400 border border-blue-500/30",
  "Flexibility": "bg-violet-500/20 text-violet-400 border border-violet-500/30",
  "Mental Wellness": "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30",
  "Improve Stamina": "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30",
  "Stay Fit": "bg-teal-500/20 text-teal-400 border border-teal-500/30",
};

export function getGoalBadgeClass(goal?: string): string {
  if (!goal) return "bg-slate-500/20 text-slate-400 border border-slate-500/30";
  return GOAL_COLORS[goal] || "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30";
}


export const SPEC_COLORS: Record<string, string> = {
  Physiotherapist: "bg-sky-500/20 text-sky-400 border border-sky-500/30",
  Nutritionist: "bg-lime-500/20 text-lime-400 border border-lime-500/30",
  Trainer: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
  Yoga: "bg-purple-500/20 text-purple-400 border border-purple-500/30",
};
