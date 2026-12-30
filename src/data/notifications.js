import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
export async function registerNotifications() {
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  if (!projectId)
    throw Error("Set the Expo project ID to enable push notifications.");
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync("default", {
      name: "Nearby requests",
      importance: Notifications.AndroidImportance.HIGH,
    });
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) throw Error("Notification permission was declined.");
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}
export const pushSupported = true;
export function listenForNotifications(open) {
  const sub = Notifications.addNotificationResponseReceivedListener(open);
  Notifications.getLastNotificationResponseAsync()
    .then(open)
    .catch(() => {});
  return () => sub.remove();
}
