# Activity 20 — Reminders and Step Sensor

> **🛠️ Stack for this lesson** — Expo SDK 58 / React Native 0.88 · development build · a physical phone (native modules do not run in Expo Go).
> **Editor:** VS Code with Node.js 22.13+ and npm · **Libraries:** `expo-sensors`, `expo-notifications`

A coach's tracker only helps if players open it. This project extends the Activity 10 step-counter dashboard with a live pedometer counter, a manual-entry fallback, and a daily 6 pm training reminder that the player can switch off whenever they like.

**Goal:** Stream live steps with `Pedometer.watchStepCount`, fall back to manual entry, and schedule or cancel a daily 6 pm reminder on its own Android channel.

**Time box:** about 55 minutes in two sittings.
- **Sitting one (~30 min):** Explore + live counter and manual fallback (rows 1 and 2). Stop at the checkpoint.
- **Sitting two (~25 min):** Notification channel, switch, scheduling, and cancelling (rows 3 to 5).

**Key words:** `Pedometer`, subscription cleanup, notification channel, trigger, permission, fallback.

---

## What You'll Build

| # | Feature | File |
|---|------|------|
| 1 | A `useLiveSteps` hook checks `Pedometer.isAvailableAsync()` and the permission, then streams the count | `hooks/useLiveSteps.js` |
| 2 | If the sensor is unavailable or denied, the screen shows a manual "add steps" input instead of a blank | `App.js` |
| 3 | An Android channel named `"Training reminders"` is created before anything is scheduled | `lib/reminders.js` |
| 4 | A switch explains the reminder, asks permission, then schedules a daily 6 pm notification | `App.js`, `lib/reminders.js` |
| 5 | Switching it off cancels the notification by its saved id | `lib/reminders.js` |

**Already in the starter:** Activity 10 dashboard (`App.js`, `components/ProgressRing.js`, `components/ManualEntry.js`, `lib/goal.js`, `lib/aggregate.js`, `lib/healthConnect.js`, `lib/manualLog.js`) and `AsyncStorage` id helpers in `lib/reminders.js`.

---

## Run It

```bash
npm install --legacy-peer-deps
npx expo start --dev-client
```

Use Node.js 22.13+ and Connect a physical Android phone with USB debugging enabled and build/install the native development app (Android Studio and the Android SDK must be installed):

```bash
npx expo run:android
```

Then start Metro with `npx expo start --dev-client` if it is not already running and open the development build on the phone. A native development build is required; Expo Go does not provide the Android pedometer permission or native modules used here. Rebuild after changing native dependencies or Android permissions. Health Connect is Android-only, so iOS uses manual step entry. The notification warnings in Expo Go are expected; use a development build for reliable reminder testing. Local iOS builds require macOS; on Windows, use EAS Build.

---

## Explore: What Has to Exist Before a Banner Shows?

Spend ~10 minutes reading:
- [Expo Notifications reference](https://docs.expo.dev/versions/latest/sdk/notifications/) (channels, permissions, and typed triggers)
- [Expo Sensors Pedometer reference](https://docs.expo.dev/versions/latest/sdk/pedometer/)
- [Android notification channels](https://developer.android.com/develop/ui/views/notifications/channels)

In your Notes doc (`Activity 20 write-up`), add a heading **Banner Checklist** and write:
1. The **three things** that must exist on Android before a scheduled notification can appear.
2. What `Pedometer.isAvailableAsync()` tells you and what it does **not**.

---

## Check: Break It on Purpose

In your Notes doc:
1. Predict what happens to your live count if you leave the screen and return **without** removing the subscription. Then test it.
2. Test the reminder with a temporary **1-minute trigger** (`SchedulableTriggerInputTypes.TIME_INTERVAL`, `seconds: 60`) before changing it back to the daily 6 pm trigger (`SchedulableTriggerInputTypes.DAILY`).

---

## Verify (Done Looks Like)

Check these steps on a real phone with your development build:

- [ ] Walking 20 steps with the screen on raises the live count.
- [ ] Leaving and returning does not double the count (the subscription was removed).
- [ ] Denying motion permission shows a working manual step-entry form.
- [ ] The `"Training reminders"` channel appears in the phone's notification settings.
- [ ] A 1-minute test trigger shows a banner while the app is in the background.
- [ ] The final daily reminder schedules for 6 pm and survives reopening the app.
- [ ] Switching the reminder off cancels it and no further banner arrives.

### Real-device test steps

1. Install and open the development build. Grant motion permission and walk with the screen open; confirm the live count increases.
2. Leave and reopen the dashboard. Confirm there is only one live counter. Deny/revoke motion permission and confirm manual entry still adds steps to today's total and weekly history.
3. In Android **Settings → Apps → Activity 20 → Notifications**, confirm the **Training reminders** channel is present.
4. To test delivery quickly, first switch reminders off. Temporarily replace the `DAILY` trigger in `lib/reminders.js` with a typed `TIME_INTERVAL` trigger (`seconds: 60`, `repeats: false`, and the same Android `channelId`). Reload the app, switch reminders on, then background the app and wait for the notification.
5. Switch the test reminder off to cancel it. Restore the `DAILY` trigger (`hour`, `minute`, and `channelId`), reload the app, and enable reminders again. Confirm the switch says **ON** and the saved reminder remains after reopening.
6. Switch reminders off and verify the saved scheduled notification is cancelled. Leave the final code on the daily `DAILY` trigger; the one-minute trigger is only a temporary test.

---

## Reminder Detective Work

If something breaks, explain which of **channel**, **permission**, and **trigger** you already checked, and ask your AI tutor questions that make you think rather than giving you the code:

- *"My reminder never shows. Ask me about the channel, the permission and the trigger one at a time, and do not give me the code."*
- *"What edge case am I missing between sensor unavailable, permission denied and permission blocked for good?"*

---

## Stretch

Optional. Pick one and note what you tried in your Notes doc:

- **Your theme.** Make the reminder about a habit that matters to you (revision, water, stretching) and let the user pick the hour.
- Use the accelerometer to detect a shake and open the "log a workout" screen.
- Read the result of `getExpoPushTokenAsync` and write down what your server would need to store with it.

---

## Show It & Device Notes

In **Activity 20 write-up**, under **Banner Checklist**, write:
- **What I built:** the live counter, the fallback, the channel, and the switch.
- **How I know it works:** which check above caught a real bug, and what the bug was.
- **One thing I would change:** maybe the reminder time or its wording.
- **AI-use log line:** `"I asked the tutor ___. I decided ___ myself."`
- Link for Activity 20 in your **M2 Portfolio Doc**.

Add an H2 called **Device Notes** with:
1. A screenshot of the live count on your real phone.
2. A screenshot of the `"Training reminders"` notification channel in Settings.
3. **80 to 150 words** on what only showed up on the real phone.

---

## Cheatsheet Items Practised

- **C5** — Local notifications need permission and an Android channel.
- **D6** — The pedometer counts from subscribing, and you remove the subscription.
- **A3** — Ask in context.
- **A6** — Detect what the platform offers.
- **C6** — What a push token is (even though you only read it in the stretch).

## Submit

A reminder that can be cancelled is a polite one. Submit the link to your Notes doc, then **Mark as Complete**.
