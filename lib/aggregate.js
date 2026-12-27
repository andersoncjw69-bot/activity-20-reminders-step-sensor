// TODO 3: Group step records into one total per local calendar day.
//
// Outcome: dailyTotals(records, days = 7, now = new Date()) returns an array of `days` objects
//          { date: 'YYYY-MM-DD', steps }, oldest first and ending with today, using the phone's LOCAL
//          date (not UTC). Days with no records appear with 0 steps. A record is { startTime, count },
//          where startTime is an ISO string. Records outside the window are ignored.
// Verify:  call it with a record at 23:30 local time yesterday and one at 00:30 today: they land in
//          different days. Call it with no records: seven zeros.
// Reflect (in your Notes doc): which two days would a UTC grouping have mixed up for a student in Malaysia?
//
// Your code below ↓
export function dailyTotals(records, days = 7, now = new Date()) {
  const totals = {};
  for (const record of records) {
    const key = localDateKey(new Date(record.startTime));
    if (!totals[key]) {
      totals[key] = 0;
    }
    totals[key] += record.count;
  }
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const key = localDateKey(date);
    result.push({ date: key, steps: totals[key] || 0 });
  }
  return result;
}

// Provided: 'YYYY-MM-DD' of a Date in local time, for labels and for matching.
const pad = (n) => String(n).padStart(2, '0');
export const localDateKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
