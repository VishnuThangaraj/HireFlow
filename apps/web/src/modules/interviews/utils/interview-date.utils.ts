export function toDateTimeLocalValue(isoString?: string): string {
  const base = isoString ? new Date(isoString) : getDefaultInterviewDate();
  if (Number.isNaN(base.getTime())) {
    return toDateTimeLocalValue();
  }
  const offsetMs = base.getTimezoneOffset() * 60000;
  return new Date(base.getTime() - offsetMs).toISOString().slice(0, 16);
}

function getDefaultInterviewDate(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return date;
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isTodayLocal(isoString: string): boolean {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return false;
  return isSameLocalDay(date, new Date());
}

export function isWithinNextDays(isoString: string, days: number): boolean {
  const now = new Date();
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return false;
  const end = new Date(now);
  end.setDate(end.getDate() + days);
  end.setHours(23, 59, 59, 999);
  return date.getTime() >= now.getTime() && date.getTime() <= end.getTime();
}

export function formatTimeRange(
  isoString: string,
  durationMinutes: number,
): string {
  const start = new Date(isoString);
  if (Number.isNaN(start.getTime())) return isoString;
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const formatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

export function formatDuration(durationMinutes: number): string {
  if (durationMinutes < 60) return `${durationMinutes}m`;
  const hours = Math.floor(durationMinutes / 60);
  const mins = durationMinutes % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

export function formatDateTile(isoString: string): {
  weekday: string;
  day: string;
  month: string;
} {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return { weekday: "---", day: "--", month: "---" };
  }
  return {
    weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
    day: d.toLocaleDateString("en-US", { day: "2-digit" }),
    month: d.toLocaleDateString("en-US", { month: "short" }),
  };
}

export function formatCountdownLabel(
  isoString: string,
  durationMinutes = 60,
): { label: string; isUrgent: boolean; isPast: boolean } {
  const target = new Date(isoString);
  if (Number.isNaN(target.getTime())) {
    return { label: "", isUrgent: false, isPast: false };
  }
  const now = Date.now();
  const diffMs = target.getTime() - now;
  const endMs = target.getTime() + durationMinutes * 60000;

  if (diffMs <= 0 && now <= endMs) {
    return { label: "Happening now", isUrgent: true, isPast: false };
  }

  if (diffMs < 0) {
    const absMins = Math.floor(Math.abs(diffMs) / 60000);
    const absHours = Math.floor(absMins / 60);
    const absDays = Math.floor(absHours / 24);
    if (absDays >= 7) {
      return {
        label: target.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        isUrgent: false,
        isPast: true,
      };
    }
    if (absDays >= 1) {
      return { label: `${absDays}d ago`, isUrgent: false, isPast: true };
    }
    if (absHours >= 1) {
      return { label: `${absHours}h ago`, isUrgent: false, isPast: true };
    }
    return {
      label: absMins <= 1 ? "Just passed" : `${absMins}m ago`,
      isUrgent: false,
      isPast: true,
    };
  }

  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 60) {
    return {
      label: diffMins <= 1 ? "Starting now" : `In ${diffMins}m`,
      isUrgent: true,
      isPast: false,
    };
  }
  if (diffHours < 24) {
    const remMins = diffMins % 60;
    return {
      label: remMins > 0 ? `In ${diffHours}h ${remMins}m` : `In ${diffHours}h`,
      isUrgent: diffHours <= 4,
      isPast: false,
    };
  }
  if (diffDays === 1) {
    return { label: "Tomorrow", isUrgent: false, isPast: false };
  }
  return { label: `In ${diffDays}d`, isUrgent: false, isPast: false };
}

export function getInterviewGroupLabel(isoString: string): string {
  const target = new Date(isoString);
  if (Number.isNaN(target.getTime())) return "Scheduled";
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  if (isSameLocalDay(target, now)) return "Today";
  if (isSameLocalDay(target, tomorrow)) return "Tomorrow";

  const endOfWeek = new Date(now);
  endOfWeek.setDate(now.getDate() + 7);
  endOfWeek.setHours(23, 59, 59, 999);

  if (target.getTime() > now.getTime() && target.getTime() <= endOfWeek.getTime()) {
    return "This Week";
  }

  if (target.getTime() > endOfWeek.getTime()) {
    return "Later Upcoming";
  }

  return "Earlier";
}
