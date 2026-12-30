import React from "react";
import { Platform, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-screens/experimental";

// The native tab host supplies the occupied bottom edge, including changes
// after rotation or switching between gesture and three-button navigation.
export default function TabContentFrame({ children }) {
  return (
    <SafeAreaView edges={{ bottom: true }} insetType="all" style={styles.frame}>
      {children}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  frame: { flex: 1, marginBottom: Platform.OS === "android" ? 12 : 0 },
});
