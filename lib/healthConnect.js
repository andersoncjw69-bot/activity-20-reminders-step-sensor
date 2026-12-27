import { Linking } from 'react-native';
import { getSdkStatus, SdkAvailabilityStatus, initialize, requestPermission, readRecords } from 'react-native-health-connect';

// Provided (from Activity 09): availability, permission and a read of the last N days of Steps records.
const PLAY_STORE_URL = 'market://details?id=com.google.android.apps.healthdata';

export async function prepareHealthConnect() {
  const status = await getSdkStatus();
  if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) {
    await Linking.openURL(PLAY_STORE_URL);
    return false;
  }
  await initialize();
  const granted = await requestPermission([{ accessType: 'read', recordType: 'Steps' }]);
  return granted.some((g) => g.recordType === 'Steps');
}

export async function readStepRecords(days) {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0); // from midnight, local time, N-1 days ago
  const { records } = await readRecords('Steps', {
    timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
  });
  return records;
}
