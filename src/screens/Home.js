import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Screen, Status, Action } from "../components/UI";
import { api } from "../data/api";
import { position } from "../data/device";

const paths = {
  plus: "M12 5v14M5 12h14",
  map: "m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15",
  arrow: "m9 5 7 7-7 7",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0z",
};
function Icon({ name, color = "#dcf4f4", size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
const categoryNames = {
  Medical: "Medical",
  Food: "Food & groceries",
  Vehicle: "Transport",
  Other: "Other",
};
function RequestCard({ request, onPress }) {
  const { category, urgent, message, name, place, distance, created } = request;
  const location = [place, distance != null && distance.toFixed(1) + " km away"]
    .filter(Boolean)
    .join(" · ");
  const date = new Date(created);
  const when =
    date.toDateString() === new Date().toDateString()
      ? date.toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        })
      : date.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the request chat"
      onPress={onPress}
      style={({ pressed }) => [s.request, pressed && s.pressed]}
    >
      <View style={s.row}>
        <Text style={[s.category, s.grow]}>
          {categoryNames[category] || category}
        </Text>
        {urgent && <Text style={s.urgent}>Urgent</Text>}
        <Icon name="arrow" size={15} />
      </View>
      <Text style={s.message} numberOfLines={3}>
        {message}
      </Text>
      <Text style={s.meta}>
        {name || "Neighbor"} · {when}
      </Text>
      {!!location && (
        <View style={s.row}>
          <Icon name="pin" size={14} />
          <Text style={[s.meta, s.grow]}>{location}</Text>
        </View>
      )}
    </Pressable>
  );
}
export function Home({ navigation }) {
  const [all, setAll] = useState(false),
    [warning, setWarning] = useState("");
  const [save] = api.useSaveProfileMutation(),
    me = api.useMeQuery(),
    q = api.useRequestsQuery(all, { pollingInterval: 12000 }),
    people = api.useNearbyQuery(undefined, { pollingInterval: 15000 });
  async function refresh() {
    try {
      const loc = await position();
      await save(loc).unwrap();
      await Promise.all([q.refetch(), people.refetch()]);
      setWarning("");
    } catch (e) {
      setWarning(e?.data?.message || e.message || "Location unavailable.");
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  const firstName = me.data?.name?.trim().split(/\s+/)[0];
  const rows = q.currentData;
  return (
    <Screen tabScreen>
      <View style={s.page}>
        <View style={s.intro}>
          <Text style={s.greeting} numberOfLines={2}>
            {firstName ? "Hello, " + firstName : "Welcome back"}
          </Text>
          {people.data && !warning && (
            <Text style={s.meta}>
              {people.data.length}{" "}
              {people.data.length === 1 ? "neighbor" : "neighbors"} within 10 km
            </Text>
          )}
        </View>
        <View style={s.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate("Ask")}
            style={({ pressed }) => [s.tile, s.primary, pressed && s.pressed]}
          >
            <Icon name="plus" color="#104d52" />
            <Text style={s.primaryText}>Ask for help</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate("Map")}
            style={({ pressed }) => [s.tile, s.secondary, pressed && s.pressed]}
          >
            <Icon name="map" />
            <Text style={s.tileText}>Nearby map</Text>
          </Pressable>
        </View>
        <View style={s.board}>
          <Text accessibilityRole="header" style={s.title}>
            Help requests
          </Text>
          <View style={s.filters}>
            {[
              [false, "Nearby · 10 km"],
              [true, "All locations"],
            ].map(([value, label]) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityState={{ selected: all === value }}
                onPress={() => setAll(value)}
                style={({ pressed }) => [
                  s.filter,
                  all === value && s.selected,
                  pressed && s.pressed,
                ]}
              >
                <Text style={[s.filterText, all === value && s.selectedText]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
          {!!warning && !all && (
            <View style={s.notice}>
              <Text style={s.meta}>{warning}</Text>
              <Action onPress={refresh}>Update location</Action>
            </View>
          )}
          <Status query={{ ...q, isLoading: !rows && q.isFetching }} />
          {rows?.length === 0 && !q.isError && (!warning || all) && (
            <View style={s.empty}>
              <Text style={s.message}>
                {all ? "No open requests yet" : "No open requests nearby"}
              </Text>
              {!all && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setAll(true)}
                  style={s.emptyLink}
                >
                  <Text style={s.link}>See all locations</Text>
                </Pressable>
              )}
            </View>
          )}
          {rows?.map((request) => (
            <RequestCard
              key={request._id}
              request={request}
              onPress={() =>
                navigation.navigate("Request chat", { room: request._id })
              }
            />
          ))}
        </View>
        {me.data && !me.data.complete && (
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate("Profile")}
            style={({ pressed }) => [s.profile, pressed && s.pressed]}
          >
            <View style={s.grow}>
              <Text style={s.tileText}>Complete your profile</Text>
              <Text style={s.meta}>
                Add your details to send chat messages.
              </Text>
            </View>
            <Icon name="arrow" size={16} />
          </Pressable>
        )}
      </View>
    </Screen>
  );
}
const s = StyleSheet.create({
  page: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    gap: 20,
    paddingVertical: 4,
  },
  intro: { gap: 4 },
  greeting: {
    color: "white",
    fontSize: 28,
    lineHeight: 35,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    flexGrow: 1,
    flexBasis: 125,
    minHeight: 52,
    borderRadius: 16,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
  },
  primary: { backgroundColor: "#afefe1" },
  secondary: {
    backgroundColor: "#224e75",
    borderWidth: 1,
    borderColor: "#88b0c4",
  },
  primaryText: {
    color: "#104d52",
    fontWeight: "700",
    fontSize: 15,
    flexShrink: 1,
  },
  tileText: { color: "white", fontWeight: "600", fontSize: 15, flexShrink: 1 },
  board: { gap: 10 },
  title: { color: "white", fontSize: 22, lineHeight: 28, fontWeight: "700" },
  filters: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 14,
    backgroundColor: "#243b66",
  },
  filter: {
    flex: 1,
    padding: 6,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  selected: { backgroundColor: "#47618a" },
  filterText: { fontSize: 14, color: "#d3dfed", textAlign: "center" },
  selectedText: { color: "white", fontWeight: "700" },
  request: {
    backgroundColor: "#253f6e",
    borderColor: "#6780a4",
    borderWidth: 1,
    borderRadius: 18,
    padding: 15,
    gap: 7,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  grow: { flex: 1, minWidth: 0 },
  category: { color: "#b2f0df", fontWeight: "700", fontSize: 14 },
  urgent: { color: "#ffe0ac", fontSize: 13, fontWeight: "700" },
  message: { color: "white", fontSize: 17, fontWeight: "600", lineHeight: 24 },
  meta: { color: "#e1ebf5", fontSize: 14, lineHeight: 20 },
  notice: { gap: 8 },
  empty: { backgroundColor: "#ffffff10", borderRadius: 16, padding: 15 },
  emptyLink: { minHeight: 44, justifyContent: "center" },
  link: { color: "#d9fff2", fontSize: 15, fontWeight: "600" },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: "#ffffff55",
  },
  pressed: { opacity: 0.82 },
});
