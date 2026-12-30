import { createNativeBottomTabNavigator } from "@react-navigation/bottom-tabs/unstable";

export const createTabs = createNativeBottomTabNavigator;
export const barOptions = {
  overrideScrollViewContentInsetAdjustmentBehavior: false,
  tabBarControllerMode: "tabBar",
  tabBarBlurEffect: "systemChromeMaterialDark",
  tabBarStyle: {
    backgroundColor: "rgba(30,56,92,0.84)",
    shadowColor: "rgba(179,219,237,0.20)",
  },
};

export function tabIcon({ symbol }) {
  return ({ focused }) => ({
    type: "sfSymbol",
    name: focused ? symbol + ".fill" : symbol,
  });
}
