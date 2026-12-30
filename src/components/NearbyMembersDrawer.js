import React from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action, Label, Status } from "./UI";
import { navigationTheme } from "./navigationTheme";

export default function NearbyMembersDrawer({
  visible,
  onClose,
  query,
  onSelect,
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessible={false}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              paddingBottom: Math.max(16, insets.bottom),
              paddingLeft: Math.max(18, insets.left),
              paddingRight: Math.max(18, insets.right),
            },
          ]}
        >
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>
              Nearby members
            </Text>
            <Action onPress={onClose}>Close</Action>
          </View>
          <Status query={query} />
          <FlatList
            data={query.data || []}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              !query.isFetching && !query.isError ? (
                <Label muted>No members nearby.</Label>
              ) : null
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => onSelect(item._id)}
                style={({ pressed }) => [
                  styles.member,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.name}>
                  {item.name || item.username || "Community member"}
                </Text>
                <Label muted>
                  {item.online ? "Online" : "Offline"}
                  {Number.isFinite(item.distance)
                    ? " · " + item.distance.toFixed(1) + " km away"
                    : ""}
                </Label>
              </Pressable>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(8,19,36,0.45)",
  },
  sheet: {
    width: "100%",
    alignSelf: "center",
    maxWidth: 680,
    maxHeight: "72%",
    minHeight: 160,
    paddingTop: 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: navigationTheme.colors.card,
    gap: 12,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: { flex: 1, color: "white", fontSize: 21, fontWeight: "700" },
  member: {
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: navigationTheme.colors.border,
  },
  name: { color: "white", fontSize: 16, fontWeight: "600" },
  pressed: { opacity: 0.75 },
});
