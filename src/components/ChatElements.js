import Svg, { Path } from "react-native-svg";
import { navigationTheme, tabColors } from "./navigationTheme";
import { showAlert } from "../data/alert";
const palette = navigationTheme.colors;
const icons = {
  Reply: "M10 5 3 12l7 7 M4 12h9c5 0 7 2 8 6",
  Pin: "m8 3 9 0-2 6 3 4v1H6v-1l4-4z M12 14v7",
  Report: "M5 21V3 M6 4c4-3 7 3 13 0v10c-6 3-9-3-13 0",
};
export function ActionChip({ title, onPress, disabled = false }) {
  const [busy, setBusy] = React.useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={busy || disabled}
      onPress={async () => {
        setBusy(true);
        try {
          await onPress();
        } catch (e) {
          showAlert(title, e?.data?.message || "Please try again.");
        } finally {
          setBusy(false);
        }
      }}
      style={({ pressed }) => [
        styles.chip,
        { opacity: busy || disabled || pressed ? 0.6 : 1 },
      ]}
    >
      <Svg width={15} height={15} viewBox="0 0 24 24" accessible={false}>
        <Path
          d={icons[title]}
          fill="none"
          stroke={palette.primary}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}
import React from "react";
import { Pressable, View, Text, StyleSheet } from "react-native";
export function SmallButton({
  children,
  onPress,
  label,
  expanded,
  disabled = false,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.smallButton,
        pressed && { opacity: 0.65 },
      ]}
    >
      <Text numberOfLines={1} style={styles.buttonText}>
        {children}
      </Text>
    </Pressable>
  );
}
export function Byline({ id, name, created, navigation }) {
  const date = new Date(created),
    today = date.toDateString() === new Date().toDateString();
  return (
    <View style={styles.byline}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"View profile of " + (name || "Community member")}
        onPress={() => navigation.navigate("Member", { id })}
        style={styles.authorButton}
      >
        <Text style={styles.author} numberOfLines={1}>
          {name || "Community member"}
        </Text>
      </Pressable>
      <Text style={styles.time} accessibilityLabel={date.toLocaleString()}>
        {today
          ? "Today"
          : date.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
        ·{" "}
        {date.toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        })}
      </Text>
    </View>
  );
}
export const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 40,
    paddingHorizontal: 9,
    borderRadius: 12,
    borderColor: palette.border,
    borderWidth: 1,
    backgroundColor: palette.background,
  },
  highlight: { borderColor: palette.primary, borderWidth: 2 },
  byline: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: 8,
  },
  authorButton: { minHeight: 32, maxWidth: "100%", justifyContent: "center" },
  author: { color: palette.primary, fontSize: 13, fontWeight: "700" },
  time: { color: tabColors.idle, fontSize: 11 },
  body: { fontSize: 15, lineHeight: 21, color: "white" },
  bubble: {
    alignSelf: "flex-start",
    maxWidth: "91%",
    minWidth: 110,
    borderRadius: 16,
    borderBottomLeftRadius: 5,
    backgroundColor: palette.background,
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  mine: {
    alignSelf: "flex-end",
    backgroundColor: palette.card,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 5,
  },
  media: { width: "82%", maxWidth: 340 },
  line: { flexDirection: "row", alignItems: "center", gap: 6 },
  smallButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 5,
    flexShrink: 1,
  },
  buttonText: { color: palette.primary, fontSize: 13, fontWeight: "600" },
  header: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: palette.card,
    borderRadius: 14,
    gap: 2,
  },
  heading: { flex: 1, color: "white", fontSize: 14, fontWeight: "700" },
  meta: { color: palette.text, fontSize: 12, lineHeight: 17 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 42,
    maxHeight: 88,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "white",
    backgroundColor: palette.background,
    borderRadius: 18,
  },
  composer: { flexDirection: "row", alignItems: "center", gap: 4 },
  preview: {
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderLeftWidth: 2,
    borderColor: palette.primary,
    backgroundColor: "#ffffff12",
  },
});
