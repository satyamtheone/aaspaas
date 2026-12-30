import { showAlert } from "../data/alert";
import TabContentFrame from "./TabContentFrame";
import React, { Fragment, useState } from "react";
import {
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
export const colors = ["#117e89", "#6353b1", "#305ab1"];
export function Label({ children, title = false, muted = false }) {
  return (
    <Text
      style={{
        color: muted ? "#d9e5f3" : "white",
        fontSize: title ? 23 : 15,
        fontWeight: title ? "700" : "400",
        lineHeight: title ? 29 : 22,
      }}
    >
      {children}
    </Text>
  );
}
export function Card({ children }) {
  return (
    <View
      style={{
        gap: 12,
        padding: 17,
        borderRadius: 23,
        borderWidth: 1,
        borderColor: "#ffffff45",
        backgroundColor: "#ffffff17",
      }}
    >
      {children}
    </View>
  );
}
export function Row({ children }) {
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 8,
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >
      {children}
    </View>
  );
}
export function Action({
  children,
  onPress,
  primary = false,
  disabled = false,
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy || disabled}
      onPress={async () => {
        setBusy(true);
        try {
          await onPress();
        } catch (e) {
          showAlert(
            "Nearby Aid Now",
            e?.data?.message ||
              e.message ||
              "Unable to connect. Please try again.",
          );
        } finally {
          setBusy(false);
        }
      }}
      style={({ pressed }) => ({
        opacity: disabled || pressed ? 0.6 : 1,
        backgroundColor: primary ? "#086f85" : "#ffffff20",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#ffffff45",
        paddingVertical: 10,
        paddingHorizontal: 14,
        minHeight: 44,
        justifyContent: "center",
      })}
    >
      {busy ? (
        <ActivityIndicator color="white" />
      ) : (
        <Text
          style={{ fontWeight: "600", color: "white", textAlign: "center" }}
        >
          {children}
        </Text>
      )}
    </Pressable>
  );
}
export function Field({ label, ...props }) {
  return (
    <View style={{ gap: 4 }}>
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#d1d6eb"
        style={{
          color: "white",
          backgroundColor: "#142c542e",
          borderRadius: 12,
          padding: 12,
          minHeight: 46,
          borderWidth: 1,
          borderColor: "#ffffff55",
        }}
        {...props}
      />
    </View>
  );
}
const layout = StyleSheet.create({
  frame: { flex: 1, minHeight: 0 },
  content: { gap: 14, padding: 16 },
  compactContent: { gap: 5, paddingHorizontal: 10, paddingVertical: 5 },
  scrollContent: { flexGrow: 1, gap: 14, padding: 16 },
});
export function Screen({
  children,
  tabScreen = false,
  scroll = true,
  compact = false,
}) {
  const ContentFrame = tabScreen ? TabContentFrame : Fragment;
  return (
    <LinearGradient colors={colors} style={layout.frame}>
      <SafeAreaView
        style={layout.frame}
        edges={tabScreen ? ["left", "right"] : ["left", "right", "bottom"]}
      >
        <ContentFrame>
          <KeyboardAvoidingView
            style={layout.frame}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            {scroll ? (
              <ScrollView
                style={layout.frame}
                contentContainerStyle={layout.scrollContent}
                keyboardShouldPersistTaps="handled"
              >
                {children}
              </ScrollView>
            ) : (
              <View
                style={[
                  layout.frame,
                  layout.content,
                  compact && layout.compactContent,
                ]}
              >
                {children}
              </View>
            )}
          </KeyboardAvoidingView>
        </ContentFrame>
      </SafeAreaView>
    </LinearGradient>
  );
}
export function Status({ query }) {
  if (query.isLoading) return <ActivityIndicator color="white" />;
  if (query.isError)
    return (
      <Card>
        <Label>{query.error?.data?.message || "Unable to load data."}</Label>
        <Action onPress={query.refetch}>Retry</Action>
      </Card>
    );
  return null;
}
