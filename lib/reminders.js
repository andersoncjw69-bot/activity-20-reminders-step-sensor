import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const REMINDER_CHANNEL_ID = 'training-reminders';
export const REMINDER_CHANNEL_NAME = 'Training reminders';
export const REMINDER_ID_KEY = 'm2.reminderNotificationId';
export const DEFAULT_REMINDER_HOUR = 18;
export const DEFAULT_REMINDER_MINUTE = 0;

export async function loadReminderId() {
  return AsyncStorage.getItem(REMINDER_ID_KEY);
}

export async function saveReminderId(id) {
  await AsyncStorage.setItem(REMINDER_ID_KEY, id);
}

export async function clearReminderId() {
  await AsyncStorage.removeItem(REMINDER_ID_KEY);
}

export async function loadActiveReminderId() {
  const id = await loadReminderId();
  if (!id) return null;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  if (scheduled.some((notification) => notification.identifier === id)) return id;

  await clearReminderId();
  return null;
}

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureReminderChannel() {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: REMINDER_CHANNEL_NAME,
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
    lightColor: '#188038',
  });
}

export async function requestReminderPermission() {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || current.status === 'granted') return true;
  if (!current.canAskAgain) return false;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted || requested.status === 'granted';
}

export async function scheduleDailyReminder({
  hour = DEFAULT_REMINDER_HOUR,
  minute = DEFAULT_REMINDER_MINUTE,
} = {}) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError('Reminder hour must be an integer from 0 to 23.');
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError('Reminder minute must be an integer from 0 to 59.');
  }

  await ensureReminderChannel();
  const permitted = await requestReminderPermission();
  if (!permitted) return null;

  await cancelReminder();

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Time to Train!',
      body: "Stay consistent. It's time for your daily training!",
      sound: true,
      ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}),
    },
  });

  try {
    await saveReminderId(id);
  } catch (error) {
    await Notifications.cancelScheduledNotificationAsync(id);
    throw error;
  }
  return id;
}

export async function cancelReminder() {
  const id = await loadReminderId();
  if (!id) return false;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  if (scheduled.some((notification) => notification.identifier === id)) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
  await clearReminderId();
  return true;
}
