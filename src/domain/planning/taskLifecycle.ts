export type TaskStatus = "pending" | "in_progress" | "paused" | "completed" | "cancelled";
export type TaskAction = "start" | "pause" | "resume" | "complete" | "cancel" | "reopen";

export function transitionTask(status: TaskStatus, action: TaskAction): TaskStatus | null {
  const transitions: Record<TaskAction, TaskStatus[]> = {
    start: ["pending"],
    pause: ["in_progress"],
    resume: ["paused"],
    complete: ["pending", "in_progress", "paused"],
    cancel: ["pending", "in_progress", "paused"],
    reopen: ["completed"],
  };
  if (!transitions[action].includes(status)) return null;
  const next: Record<TaskAction, TaskStatus> = {
    start: "in_progress",
    pause: "paused",
    resume: "in_progress",
    complete: "completed",
    cancel: "cancelled",
    reopen: "pending",
  };
  return next[action];
}

export function taskMinutesUsed(status: TaskStatus, estimatedMinutes: number | null, actualMinutes: number | null): number {
  if (status === "cancelled") return 0;
  if (status === "completed") return Math.max(0, actualMinutes ?? estimatedMinutes ?? 0);
  return Math.max(0, estimatedMinutes ?? 0);
}
