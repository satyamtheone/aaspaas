import { BrandMark } from "../components/Brand";
import { showAlert } from "../data/alert";
import React, { useState, useEffect } from "react";
import { Switch, View, Text, Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NearbyMembersDrawer from "../components/NearbyMembersDrawer";
import DiscoveryMapView from "../components/DiscoveryMapView";
import { api } from "../data/api";
import { position } from "../data/device";
import { Screen, Card, Action, Label, Field, Row } from "../components/UI";
const categories = {
  Medical: "🏥 Medical",
  Food: "🍽️ Food & Groceries",
  Vehicle: "🚗 Vehicle & Transport",
  Other: "🤝 Other",
};
export function Ask({ navigation }) {
  const [category, setCategory] = useState(""),
    [message, setMessage] = useState(""),
    [urgent, setUrgent] = useState(false),
    [create] = api.useCreateRequestMutation();
  return (
    <Screen tabScreen>
      <Card>
        <Label title>What do you need a hand with?</Label>
        <Label>Share a little detail and nearby neighbors can respond.</Label>
        <Label>Choose a category</Label>
        <Row>
          {Object.entries(categories).map(([k, v]) => (
            <Action
              primary={category === k}
              key={k}
              onPress={() => setCategory(k)}
            >
              {v}
            </Action>
          ))}
        </Row>
        <Field
          label="Describe what help you need"
          multiline
          value={message}
          onChangeText={setMessage}
        />
        <Row>
          <Label>Is this urgent?</Label>
          <Switch value={urgent} onValueChange={setUrgent} />
        </Row>
        <Action
          primary
          disabled={!category || !message.trim()}
          onPress={async () => {
            const r = await create({
              category,
              message,
              urgent,
              ...(await position()),
            }).unwrap();
            if (r.warning) showAlert("Help request sent", r.warning);
            setCategory("");
            setMessage("");
            setUrgent(false);
            navigation.navigate("Home");
          }}
        >
          Send help request
        </Action>
      </Card>
    </Screen>
  );
}
export function DiscoveryMap({ navigation }) {
  const q = api.useNearbyQuery(undefined, { pollingInterval: 15000 }),
    r = api.useRequestsQuery(false),
    [center, setCenter] = useState(null);
  const [open, setOpen] = useState(false),
    insets = useSafeAreaInsets();
  useEffect(() => {
    position()
      .then((p) => setCenter(p.point))
      .catch(() => {});
  }, []);
  return (
    <View style={mapStyles.frame}>
      <DiscoveryMapView
        center={center}
        members={q.data || []}
        requests={r.data || []}
        navigation={navigation}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to home"
        onPress={() =>
          navigation.canGoBack()
            ? navigation.goBack()
            : navigation.navigate("Main", { screen: "Home" })
        }
        style={[
          mapStyles.back,
          { top: insets.top + 12, left: insets.left + 12 },
        ]}
      >
        <BrandMark size={22} />
        <Text style={mapStyles.controlText}>‹ Back</Text>
      </Pressable>
      <View
        pointerEvents="box-none"
        style={[mapStyles.bottom, { bottom: Math.max(30, insets.bottom + 12) }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nearby members"
          accessibilityState={{ expanded: open }}
          style={mapStyles.launcher}
          onPress={() => setOpen(true)}
        >
          <Text style={mapStyles.controlText}>
            Nearby members{q.data ? " · " + q.data.length : ""}
          </Text>
        </Pressable>
      </View>
      <NearbyMembersDrawer
        visible={open}
        query={q}
        onClose={() => setOpen(false)}
        onSelect={(id) => {
          setOpen(false);
          navigation.navigate("Member", { id });
        }}
      />
    </View>
  );
}
const mapStyles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: "#184963" },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    position: "absolute",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: "#184963",
  },
  bottom: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  launcher: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: "#184963",
    borderWidth: 1,
    borderColor: "#8db4bd",
  },
  controlText: { color: "white", fontWeight: "700", fontSize: 16 },
});
