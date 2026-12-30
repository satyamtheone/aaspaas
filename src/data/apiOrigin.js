import { NativeModules, Platform } from "react-native";

function localApiOrigin() {
  if (!__DEV__ && Platform.OS === "web" && globalThis.location) return globalThis.location.origin + "/api";
  const port = process.env.EXPO_PUBLIC_API_PORT || "4000";
  if (__DEV__) {
    const source = Platform.OS === "web"
      ? globalThis.location?.href
      : NativeModules.SourceCode?.getConstants?.()?.scriptURL || NativeModules.SourceCode?.scriptURL;
    if (source && /^https?:\/\//i.test(source)) {
      const url = new URL(source);
      return url.protocol + "//" + url.hostname + ":" + port;
    }
  }
  return "http://localhost:" + port;
}

export const baseUrl = (process.env.EXPO_PUBLIC_API_URL || localApiOrigin()).replace(/\/$/, "");
