import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import { prepareHealthConnect, readStepRecords } from './lib/healthConnect';
import { loadManualRecords, addManualRecord } from './lib/manualLog';
import { loadGoal, saveGoal } from './lib/goal';
import { dailyTotals, localDateKey } from './lib/aggregate';
import { useLiveSteps } from './hooks/useLiveSteps';
import {
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_MINUTE,
  cancelReminder,
  configureNotificationHandler,
  loadActiveReminderId,
  scheduleDailyReminder,
} from './lib/reminders';
import ProgressRing from './components/ProgressRing';
import ManualEntry from './components/ManualEntry';

const isAndroid = Platform.OS === 'android';

export default function App() {
  const [goal, setGoal] = useState(12000);
  const [goalText, setGoalText] = useState('12000');
  const [days, setDays] = useState([]); // [{ date, steps }] oldest first, 7 entries
  const [ready, setReady] = useState(!isAndroid);
  const [healthConnectAvailable, setHealthConnectAvailable] = useState(false);
  const [dashboardError, setDashboardError] = useState(null);

  // Activity 20: live pedometer state and daily reminder switch state.
  const { liveSteps, status: sensorStatus, error: sensorError } = useLiveSteps();
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderStatus, setReminderStatus] = useState('OFF');
  const [reminderBusy, setReminderBusy] = useState(false);

  const refresh = useCallback(async () => {
    let records = [];
    let readError = null;
    if (isAndroid && healthConnectAvailable) {
      try {
        records = await readStepRecords(7);
      } catch (error) {
        readError = error instanceof Error ? error.message : 'Health Connect could not be read.';
        setHealthConnectAvailable(false);
      }
    }

    try {
      const manualRecords = await loadManualRecords();
      setDays(dailyTotals([...records, ...manualRecords], 7));
      setDashboardError(readError);
    } catch (error) {
      setDashboardError(error instanceof Error ? error.message : 'Step history could not be loaded.');
    }
  }, [healthConnectAvailable]);

  useEffect(() => {
    configureNotificationHandler();
    loadGoal()
      .then((g) => {
        setGoal(g);
        setGoalText(String(g));
      })
      .catch((error) => {
        setDashboardError(error instanceof Error ? error.message : 'The saved step goal could not be loaded.');
      });
    loadActiveReminderId()
      .then((id) => {
        if (id) {
          setReminderEnabled(true);
          setReminderStatus('ON · Scheduled daily at 6:00 PM');
        }
      })
      .catch((error) => {
        setReminderStatus(
          `OFF · Could not load reminder status: ${error instanceof Error ? error.message : 'unknown error'}`
        );
      });
    if (isAndroid) {
      prepareHealthConnect()
        .then((available) => {
          setHealthConnectAvailable(available);
          setReady(true);
        })
        .catch((error) => {
          setDashboardError(error instanceof Error ? error.message : 'Health Connect could not be prepared.');
          setReady(true);
        });
    }
  }, []);

  // From Activity 10: keep dashboard numbers fresh on foreground return and every 60s.
  useEffect(() => {
    if (!ready) return undefined;
    refresh();
    const interval = setInterval(() => {
      refresh();
    }, 60000);
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        refresh();
      }
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [ready, refresh]);

  const onSaveGoal = async () => {
    const value = parseInt(goalText, 10);
    if (!Number.isFinite(value) || value <= 0) return;
    await saveGoal(value);
    setGoal(value);
  };

  const onAddManualSteps = useCallback(
    async (iso, count) => {
      if (!Number.isSafeInteger(count) || count <= 0) {
        throw new Error('Enter a whole number of steps greater than zero.');
      }
      await addManualRecord(iso, count);
      await refresh();
    },
    [refresh]
  );

  const enableReminder = async () => {
    setReminderBusy(true);
    try {
      const id = await scheduleDailyReminder({
        hour: DEFAULT_REMINDER_HOUR,
        minute: DEFAULT_REMINDER_MINUTE,
      });
      if (!id) {
        const permission = await Notifications.getPermissionsAsync();
        const blocked = permission.canAskAgain === false;
        setReminderEnabled(false);
        setReminderStatus(blocked ? 'OFF · Notifications blocked in device settings' : 'OFF · Permission denied');
        Alert.alert(
          blocked ? 'Notifications are blocked' : 'Permission needed',
          blocked
            ? 'Allow notifications for this app in device settings, then try again.'
            : 'Notifications are off, so the daily training reminder was not scheduled.'
        );
        return;
      }
      setReminderEnabled(true);
      setReminderStatus('ON · Scheduled daily at 6:00 PM');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred.';
      setReminderEnabled(false);
      setReminderStatus(`OFF · Could not schedule reminder: ${message}`);
      Alert.alert('Could not schedule reminder', message);
    } finally {
      setReminderBusy(false);
    }
  };

  const onToggleReminder = (nextValue) => {
    if (reminderBusy) return;
    if (nextValue) {
      setReminderBusy(true);
      Alert.alert(
        'Training reminders',
        'Allow notifications to receive a daily training reminder at 6:00 PM.',
        [
          { text: 'Not now', style: 'cancel', onPress: () => setReminderBusy(false) },
          { text: 'Continue', onPress: enableReminder },
        ],
        { cancelable: false }
      );
      return;
    }

    setReminderBusy(true);
    cancelReminder()
      .then(() => {
        setReminderEnabled(false);
        setReminderStatus('OFF');
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : 'An unexpected error occurred.';
        setReminderStatus(`Could not cancel reminder: ${message}`);
        Alert.alert('Could not cancel reminder', message);
      })
      .finally(() => setReminderBusy(false));
  };

  const today = days.length ? days[days.length - 1].steps : 0;
  const best = Math.max(goal, ...days.map((d) => d.steps), 1);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Today</Text>
        {!isAndroid && <Text style={styles.note}>Health Connect is Android only, so steps here are entered by hand.</Text>}
        <ProgressRing steps={today} goal={goal} />

        <View style={styles.goalRow}>
          <TextInput style={styles.input} value={goalText} onChangeText={setGoalText} keyboardType="number-pad" />
          <Pressable style={styles.button} onPress={onSaveGoal}>
            <Text style={styles.buttonText}>Set goal</Text>
          </Pressable>
        </View>

        {/* Activity 20 — Live step sensor card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Live step counter</Text>
          {sensorStatus === 'checking' ? (
            <Text style={styles.cardMeta}>Checking step sensor and permission…</Text>
          ) : sensorStatus === 'active' ? (
            <>
              <Text style={styles.liveCount}>{liveSteps.toLocaleString()} live steps</Text>
              <Text style={styles.cardMeta}>Live count for this sensor session</Text>
            </>
          ) : (
            <>
              <Text style={styles.cardMeta}>
                {sensorStatus === 'blocked'
                  ? 'Motion permission is blocked. Enable it in device settings, or enter steps manually.'
                  : sensorStatus === 'denied'
                    ? 'Motion permission was denied. You can still enter steps manually.'
                    : 'The step sensor is unavailable. You can still enter steps manually.'}
              </Text>
              {sensorStatus === 'blocked' ? (
                <Pressable
                  onPress={() => {
                    Linking.openSettings().catch((error) => {
                      Alert.alert('Could not open settings', error.message);
                    });
                  }}
                >
                  <Text style={styles.settingsLink}>Open device settings</Text>
                </Pressable>
              ) : null}
              <ManualEntry onAdd={onAddManualSteps} />
            </>
          )}
          {sensorError ? <Text style={styles.errorText}>{sensorError}</Text> : null}
        </View>

        {/* Activity 20 — Daily training reminder card */}
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchLabelWrap}>
              <Text style={styles.cardTitle}>Training reminders</Text>
              <Text style={styles.cardMeta}>Get a daily training reminder at 6:00 PM.</Text>
              <Text style={styles.cardMeta}>{reminderStatus}</Text>
            </View>
            <Switch value={reminderEnabled} onValueChange={onToggleReminder} disabled={reminderBusy} />
          </View>
        </View>

        {!isAndroid && <ManualEntry onAdd={onAddManualSteps} />}
        {dashboardError ? <Text style={styles.errorText}>{dashboardError}</Text> : null}

        <Text style={styles.subtitle}>Last 7 days</Text>
        <View style={styles.chart}>
          {days.map((d) => (
            <View key={d.date} style={styles.barColumn}>
              <View style={[styles.bar, { height: Math.max(4, (d.steps / best) * 120) }]} />
              <Text style={styles.barLabel}>{d.date.slice(8)}</Text>
              <Text style={styles.barValue}>{d.steps >= 1000 ? `${(d.steps / 1000).toFixed(1)}k` : d.steps}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.note}>Today is {localDateKey(new Date())}.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingTop: 56, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '700', alignSelf: 'flex-start', marginBottom: 8 },
  subtitle: { fontSize: 18, fontWeight: '600', alignSelf: 'flex-start', marginTop: 24, marginBottom: 8 },
  note: { color: '#5f6368', marginVertical: 8, alignSelf: 'flex-start' },
  goalRow: { flexDirection: 'row', marginTop: 16, alignSelf: 'stretch' },
  input: { flex: 1, borderWidth: 1, borderColor: '#c4c7c5', borderRadius: 8, paddingHorizontal: 12, height: 44 },
  button: { marginLeft: 8, backgroundColor: '#188038', paddingHorizontal: 18, justifyContent: 'center', borderRadius: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
  card: {
    alignSelf: 'stretch',
    marginTop: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dadce0',
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#202124' },
  cardMeta: { fontSize: 13, color: '#5f6368', marginTop: 4 },
  liveCount: { fontSize: 24, fontWeight: '700', color: '#188038', marginTop: 8 },
  errorText: { fontSize: 12, color: '#b3261e', marginTop: 6 },
  settingsLink: { color: '#1769aa', fontWeight: '600', marginTop: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabelWrap: { flex: 1, paddingRight: 12 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', alignSelf: 'stretch', height: 180 },
  barColumn: { alignItems: 'center', flex: 1 },
  bar: { width: 22, backgroundColor: '#4285F4', borderRadius: 4 },
  barLabel: { marginTop: 4, color: '#5f6368', fontSize: 12 },
  barValue: { fontSize: 11, color: '#202124' },
});
