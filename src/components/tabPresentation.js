import React from "react";
import { View, StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Svg, { Path } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { navigationTheme, tabColors } from "./navigationTheme";
export const createTabs = createBottomTabNavigator;
function TabIcon({ path, focused, color }) {
  return (
    <View style={[styles.icon, focused && styles.active]}>
      <Svg width={22} height={22} viewBox="0 0 24 24" accessible={false}>
        <Path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={focused ? 2.2 : 1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
const styles = StyleSheet.create({
  icon: {
    width: 54,
    height: 30,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  active: { backgroundColor: "rgba(149,245,226,0.16)" },
  bar: {
    backgroundColor: "transparent",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: navigationTheme.colors.border,
  },
  item: { paddingVertical: 2 },
  label: { fontSize: 11, fontWeight: "600" },
});

export const barOptions = {
  tabBarLabelPosition: "below-icon",
  tabBarHideOnKeyboard: true,
  tabBarStyle: styles.bar,
  tabBarItemStyle: styles.item,
  tabBarLabelStyle: styles.label,
  tabBarBackground: () => (
    <LinearGradient
      colors={tabColors.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  ),
};
export function tabIcon({ path }) {
  return (props) => <TabIcon {...props} path={path} />;
}
