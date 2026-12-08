import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

const REMINDER_ID = 1;

export const notificationsSupported = () => Capacitor.isNativePlatform();

export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  try {
    const status = await LocalNotifications.requestPermissions();
    return status.display === "granted";
  } catch {
    return false;
  }
}

export async function scheduleDailyReminder(): Promise<void> {
  if (!notificationsSupported()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  } catch {
    /* none scheduled */
  }
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_ID,
          title: "Bible · Daily reading",
          body: "Your daily scripture is waiting. Open the app to read and pray.",
          schedule: { on: { hour: 8, minute: 0 }, allowWhileIdle: true },
        },
      ],
    });
  } catch {
    /* scheduling failed; ignore on web */
  }
}

export async function cancelDailyReminder(): Promise<void> {
  if (!notificationsSupported()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  } catch {
    /* none scheduled */
  }
}