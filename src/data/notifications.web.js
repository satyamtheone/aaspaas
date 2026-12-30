export const pushSupported = false;
export function listenForNotifications() {
  return () => {};
}
export async function registerNotifications() {
  throw Error("Push registration is available in the mobile app.");
}
