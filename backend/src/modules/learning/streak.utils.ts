/**
 * Utility functions for streak calculations and timezone-safe date operations.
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
 * Falls back safely to UTC if timezone is invalid or unspecified.
 */
export function formatDateInTimezone(dateInput: Date | string | number, timeZone?: string): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '';

  if (timeZone) {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(d);
    } catch {
      // Ignore invalid timezone and fallback to UTC
    }
  }

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/**
 * Returns today's date in YYYY-MM-DD for the given timezone.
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
  todayStr: string
): StreakCalculationResult {
  if (!activityDates || activityDates.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const yesterdayStr = getPreviousDateStr(todayStr);
  let currentStreak = 0;
  let checkDate: string | null = null;

  if (activityDates.has(todayStr)) {
    checkDate = todayStr;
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

