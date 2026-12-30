import { createNativeBottomTabNavigator } from "@react-navigation/bottom-tabs/unstable";
import { navigationTheme } from "./navigationTheme";

export const createTabs = createNativeBottomTabNavigator;
export const barOptions = {
  tabBarLabelVisibilityMode: "labeled",
  tabBarIconSize: 24,
  tabBarStyle: { backgroundColor: navigationTheme.colors.card },
  tabBarActiveIndicatorColor: "#28586a",
  tabBarRippleColor: "rgba(168,255,241,0.18)",
};

const icons = {
  Home: require("../../assets/tabs/home.png"),
  Chat: require("../../assets/tabs/chat.png"),
  Ask: require("../../assets/tabs/ask.png"),
  Profile: require("../../assets/tabs/profile.png"),
};

export function tabIcon({ name }) {
  return { type: "image", source: icons[name] };
}
