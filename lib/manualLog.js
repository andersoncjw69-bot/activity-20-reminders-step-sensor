import AsyncStorage from '@react-native-async-storage/async-storage';

// Provided: the iPhone / no-Health-Connect path. Steps typed by hand, saved with the same shape the
// list expects: { id, startTime, endTime, count, source: 'manual' }.
const KEY = 'm2.manualSteps';

export async function loadManualRecords() {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function addManualRecord(dateISO, steps) {
  const records = await loadManualRecords();
  const record = { id: `manual-${dateISO}-${records.length}`, startTime: dateISO, endTime: dateISO, count: steps, source: 'manual' };
  const next = [record, ...records];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
