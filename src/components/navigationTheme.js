import { BrandTitle } from "./Brand";
import { DarkTheme } from "@react-navigation/native";

export const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: "#a8fff1",
    text: "#f4f8ff",
    card: "#184963",
    background: "#263f77",
    border: "rgba(179,219,237,0.20)",
  },
};

export const tabColors = {
  selected: navigationTheme.colors.primary,
  idle: "#c4d5e8",
  gradient: ["#154f60", "#343e73", "#253e75"],
};

export const headerOptions = {
  headerTitle: BrandTitle,
  headerStyle: { backgroundColor: "#176f86" },
  headerTintColor: navigationTheme.colors.text,
  headerShadowVisible: false,
};
