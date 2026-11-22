/**
 * AlgoStack Daily Streak & Timezone-Safe Date Calculator
 *
 * Rules:
 * - An activity counts only if it is a real activity completed by the authenticated user.
 * - Multiple activities on the same calendar day count as one day.
 * - Consecutive calendar days increase the streak.
 * - Missing a day breaks the current streak.
 * - If the user has activity today, count backward from today.
 * - If the user's latest activity was yesterday, count backward from yesterday.
 * - If the latest activity is older than yesterday, current streak is 0.
 * - Never force a minimum streak such as Math.max(streak, 1).
 * - Use consistent date/timezone handling so midnight does not incorrectly create or break a streak.
 * - A new account with no activity must show 0 days.
 */

/**
 * Returns previous calendar day string in YYYY-MM-DD format using UTC noon arithmetic to avoid DST distortion.
 */
export function getPreviousDateStr(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split('T')[0];
}

/**
 * Returns next calendar day string in YYYY-MM-DD format using UTC noon arithmetic.
 */
export function getNextDateStr(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().split('T')[0];
}

/**
 * Formats a given Date, timestamp, or ISO string into YYYY-MM-DD in the specified timezone.
 * Defaults to the browser's local timezone.
 */
export function formatDateInTimezone(dateInput: Date | string | number, timeZone?: string): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '';

  const tz = timeZone || (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined);

  if (tz) {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(d);
    } catch {
      // Fallback
    }
  }

  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/**
 * Returns today's date in YYYY-MM-DD for the given or local timezone.
 */
export function getTodayDateStr(timeZone?: string): string {
  return formatDateInTimezone(new Date(), timeZone);
}

export interface StreakCalculationResult {
  currentStreak: number;
  bestStreak: number;
}

/**
 * Computes daily streak according to AlgoStack rules:
 * - Activity counts only if in activityDates set (real activity).
 * - Multiple activities on same day count as one day.
 * - Missing a day breaks the current streak.
 * - If activity today, count backward from today.
 * - If latest activity was yesterday, count backward from yesterday.
 * - If latest activity is older than yesterday, current streak is 0.
 * - Never force a minimum streak such as Math.max(streak, 1).
 * - A new account with no activity must show 0.
 */
export function calculateStreak(
  activityDates: Set<string>,
  todayStr?: string
): StreakCalculationResult {
  if (!activityDates || activityDates.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const today = todayStr || getTodayDateStr();
  const yesterdayStr = getPreviousDateStr(today);
  let currentStreak = 0;
  let checkDate: string | null = null;

  if (activityDates.has(today)) {
    checkDate = today;
  } else if (activityDates.has(yesterdayStr)) {
    checkDate = yesterdayStr;
  } else {
    currentStreak = 0;
  }

  if (checkDate) {
    while (activityDates.has(checkDate)) {
      currentStreak++;
      checkDate = getPreviousDateStr(checkDate);
    }
  }

  // Calculate best streak across all history
  const sortedDates = Array.from(activityDates).sort();
  let bestStreak = 0;
  let currentRun = 0;
  let expectedNextDate: string | null = null;

  for (const dateStr of sortedDates) {
    if (expectedNextDate === null) {
      currentRun = 1;
    } else if (dateStr === expectedNextDate) {
      currentRun++;
    } else if (dateStr > expectedNextDate) {
      bestStreak = Math.max(bestStreak, currentRun);
      currentRun = 1;
    }
    expectedNextDate = getNextDateStr(dateStr);
  }
  bestStreak = Math.max(bestStreak, currentRun, currentStreak);

  return { currentStreak, bestStreak };
}

/**
 * Calculates streak and weekly progress from authenticated local activity storage.
 * Only real completed activity by the user is counted.
 */
export function calculateLocalStreak(userId?: string): {
  currentStreak: number;
  bestStreak: number;
  weeklyProgress: boolean[];
} {
  try {
    const activityDates = new Set<string>();

    const progressStr = localStorage.getItem('recallhub_vault_progress');
    if (progressStr) {
      const items = JSON.parse(progressStr);
      if (Array.isArray(items)) {
        for (const p of items) {
          // Verify user ownership if userId specified on record
          if (userId && p.userId && p.userId !== userId) continue;
          const date = p.updatedAt || p.testCompletedAt || p.lastActiveRevisionAt;
          if (date) {
            const formatted = formatDateInTimezone(date);
            if (formatted) activityDates.add(formatted);
          }
        }
      }
    }

    const attemptsStr = localStorage.getItem('recallhub_remembering_attempts');
    if (attemptsStr) {
      const attempts = JSON.parse(attemptsStr);
      if (Array.isArray(attempts)) {
        for (const a of attempts) {
          if (userId && a.userId && a.userId !== userId) continue;
          if (a.completedAt) {
            const formatted = formatDateInTimezone(a.completedAt);
            if (formatted) activityDates.add(formatted);
          }
        }
      }
    }

    const { currentStreak, bestStreak } = calculateStreak(activityDates);

    // Compute weekly progress (Monday through Sunday of current week)
    const now = new Date();
    const currentDayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday...
    const mondayOffset = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
    
    const weeklyProgress = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() + mondayOffset + i);
      const dateStr = formatDateInTimezone(d);
      return activityDates.has(dateStr);
    });

    return { currentStreak, bestStreak, weeklyProgress };
  } catch (err) {
    console.error('Failed to calculate local streak:', err);
    return {
      currentStreak: 0,
      bestStreak: 0,
      weeklyProgress: [false, false, false, false, false, false, false],
    };
  }
}
