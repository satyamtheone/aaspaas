import { navigationTheme } from "./navigationTheme";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
  StyleSheet,
} from "react-native";
import { useSelector } from "react-redux";
import { baseUrl } from "../data/api";
import { loadPhoto } from "../data/chatMedia";

export default function ChatPhoto({ id, expanded = false, onOpen }) {
  const token = useSelector((s) => s.session.token);
  const [file, setFile] = useState(null),
    [failed, setFailed] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true,
      resource;
    const abort = new AbortController();
    setFailed(false);
    setFile(null);
    loadPhoto(baseUrl + "/media/" + encodeURIComponent(id), token, abort.signal)
      .then((result) => {
        if (!active) {
          result.release();
          return;
        }
        resource = result;
        setFile(result.uri);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      abort.abort();
      resource?.release();
    };
  }, [id, token, attempt]);
  const frame = [styles.frame, expanded ? styles.large : styles.small];
  if (failed)
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => retry((a) => a + 1)}
        style={frame}
      >
        <Text style={styles.text}>Photo unavailable · Retry</Text>
      </Pressable>
    );
  if (!file)
    return (
      <View style={frame}>
        <ActivityIndicator
          accessibilityLabel="Loading photo"
          color={navigationTheme.colors.primary}
        />
      </View>
    );
  const image = (
    <Image
      accessibilityLabel="Shared photo"
      source={{ uri: file }}
      resizeMode={expanded ? "contain" : "cover"}
      style={StyleSheet.absoluteFill}
      onError={() => setFailed(true)}
    />
  );
  return onOpen ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="View photo"
      onPress={onOpen}
      style={frame}
    >
      {image}
    </Pressable>
  ) : (
    <View style={frame}>{image}</View>
  );
}
const styles = StyleSheet.create({
  frame: {
    width: "100%",
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: navigationTheme.colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  small: { height: 164 },
  large: { height: 320 },
  text: { fontSize: 13, color: "white" },
});
