import assert from 'node:assert/strict';

/**
 * Mirror of AlgoStack streakCalculator logic for rigorous unit testing
 */
function getPreviousDateStr(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split('T')[0];
}

function getNextDateStr(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().split('T')[0];
}

function formatDateInTimezone(dateInput, timeZone) {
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
      // Fallback
    }
  }

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function calculateStreak(activityDates, todayStr) {
  if (!activityDates || activityDates.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const yesterdayStr = getPreviousDateStr(todayStr);
  let currentStreak = 0;
  let checkDate = null;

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

  const sortedDates = Array.from(activityDates).sort();
  let bestStreak = 0;
  let currentRun = 0;
  let expectedNextDate = null;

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

console.log('=== RUNNING ALGOSTACK DAILY STREAK AUDIT TESTS ===\n');

const today = '2026-09-25';
const d = (daysAgo) => {
  let curr = today;
  for (let i = 0; i < daysAgo; i++) curr = getPreviousDateStr(curr);
  return curr;
};

// Test 1: No activity → 0
{
  const res = calculateStreak(new Set(), today);
  assert.equal(res.currentStreak, 0, 'No activity current streak must be 0');
  assert.equal(res.bestStreak, 0, 'No activity best streak must be 0');
  console.log('✔ Test 1 Passed: No activity → 0 (best: 0)');
}

// Test 2: Activity today → 1
{
  const res = calculateStreak(new Set([today]), today);
  assert.equal(res.currentStreak, 1, 'Activity today must yield streak 1');
  assert.equal(res.bestStreak, 1, 'Activity today must yield best streak 1');
  console.log('✔ Test 2 Passed: Activity today → 1');
}

// Test 3: Activity today + yesterday → 2
{
  const res = calculateStreak(new Set([today, d(1)]), today);
  assert.equal(res.currentStreak, 2, 'Activity today + yesterday must yield streak 2');
  assert.equal(res.bestStreak, 2, 'Activity today + yesterday must yield best streak 2');
  console.log('✔ Test 3 Passed: Activity today + yesterday → 2');
}

// Test 4: Activity for 5 consecutive days → 5
{
  const res = calculateStreak(new Set([today, d(1), d(2), d(3), d(4)]), today);
  assert.equal(res.currentStreak, 5, '5 consecutive days ending today must yield streak 5');
  assert.equal(res.bestStreak, 5, '5 consecutive days ending today must yield best streak 5');
  console.log('✔ Test 4 Passed: Activity for 5 consecutive days ending today → 5');
}

// Test 4b: Activity for 5 consecutive days ending yesterday (user hasn't logged today yet) → 5
{
  const res = calculateStreak(new Set([d(1), d(2), d(3), d(4), d(5)]), today);
  assert.equal(res.currentStreak, 5, '5 consecutive days ending yesterday must preserve streak 5');
  assert.equal(res.bestStreak, 5, '5 consecutive days ending yesterday must yield best streak 5');
  console.log('✔ Test 4b Passed: Activity for 5 consecutive days ending yesterday → 5');
}

// Test 5: Activity today with multiple actions → still 1
{
  // Simulating multiple actions on the same day adding to the date set
  const dates = new Set();
  dates.add(formatDateInTimezone('2026-09-25T08:00:00Z', 'UTC'));
  dates.add(formatDateInTimezone('2026-09-25T14:30:00Z', 'UTC'));
  dates.add(formatDateInTimezone('2026-09-25T20:15:00Z', 'UTC'));
  assert.equal(dates.size, 1, 'Multiple actions on same calendar day must produce 1 unique date');

  const res = calculateStreak(dates, today);
  assert.equal(res.currentStreak, 1, 'Multiple actions on same day must yield streak 1');
  console.log('✔ Test 5 Passed: Activity today with multiple actions → still 1');
}

// Test 6: Missing one day → streak resets to the consecutive days after the gap
{
  // Active today, d(1), [d(2) MISSING GAP], d(3), d(4), d(5)
  const res = calculateStreak(new Set([today, d(1), d(3), d(4), d(5)]), today);
  assert.equal(res.currentStreak, 2, 'Missing day d(2) must reset current streak to 2 (today + d(1))');
  assert.equal(res.bestStreak, 3, 'Best streak should retain the earlier 3-day run (d(3), d(4), d(5))');
  console.log('✔ Test 6 Passed: Missing one day → resets to consecutive days after gap (current: 2, best: 3)');
}

// Test 7: Latest activity 2+ days ago → 0
{
  // Active d(2), d(3), d(4) - latest was 2 days ago
  const res = calculateStreak(new Set([d(2), d(3), d(4)]), today);
  assert.equal(res.currentStreak, 0, 'Latest activity 2+ days ago must yield streak 0');
  assert.equal(res.bestStreak, 3, 'Best streak should retain previous 3-day run');
  console.log('✔ Test 7 Passed: Latest activity 2+ days ago → 0 (best: 3)');
}

// Test 8: Timezone & midnight handling
{
  // An activity late at night in New York (23:30 local) and next morning (08:30 local)
  // In UTC, 23:30 NY time on 2026-09-24 is 03:30 UTC on 2026-09-25.
  // 08:30 NY time on 2026-09-25 is 12:30 UTC on 2026-09-25.
  // Using formatDateInTimezone with America/New_York correctly identifies them as two consecutive calendar days:
  const action1 = '2026-09-25T03:30:00Z'; // 23:30 Sept 24 in NY
  const action2 = '2026-09-25T12:30:00Z'; // 08:30 Sept 25 in NY
  const nyDate1 = formatDateInTimezone(action1, 'America/New_York');
  const nyDate2 = formatDateInTimezone(action2, 'America/New_York');

  assert.equal(nyDate1, '2026-09-24');
  assert.equal(nyDate2, '2026-09-25');

  const res = calculateStreak(new Set([nyDate1, nyDate2]), '2026-09-25');
  assert.equal(res.currentStreak, 2, 'Timezone-aware streak must recognize consecutive days across midnight');
  console.log('✔ Test 8 Passed: Timezone-aware midnight handling preserves consecutive days');
}

// Test 9: Month and Year boundary handling
{
  // Activity on 2025-12-31 and 2026-01-01
  const res = calculateStreak(new Set(['2025-12-31', '2026-01-01']), '2026-01-01');
  assert.equal(res.currentStreak, 2, 'Year boundary must maintain consecutive streak');
  console.log('✔ Test 9 Passed: Year boundary (Dec 31 -> Jan 1) maintains streak 2');

  // Leap year Feb 28 -> Mar 1 in 2026 (non-leap year)
  assert.equal(getPreviousDateStr('2026-03-01'), '2026-02-28');
  console.log('✔ Test 9b Passed: Month boundary (Mar 1 -> Feb 28) correctly handled');
}

console.log('\n=== ALL 9 AUDIT TESTS PASSED PERFECTLY ===');
