import { BrandLoading } from "./src/components/Brand";
import React, { useEffect } from "react";
import { Provider, useSelector } from "react-redux";
import { AppState, StatusBar } from "react-native";
import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { listenForNotifications } from "./src/data/notifications";
import { api, restore, store } from "./src/data/api";
import { Screen, Status, Action, Label } from "./src/components/UI";
import { Auth, Legal, Gate, Member, Deletion } from "./src/screens/Account";
import {
  navigationTheme,
  headerOptions,
} from "./src/components/navigationTheme";
import MainTabs from "./src/components/MainTabs";
import { DiscoveryMap } from "./src/screens/Discovery";
import { Chat, Fulfill, Reference } from "./src/screens/Chat";
import { Moderation, Report } from "./src/screens/Safety";
const stack = createNativeStackNavigator(),
  nav = createNavigationContainerRef();
const paths = {
  Main: {
    screens: {
      Home: { path: "", alias: ["auth"] },
      Ask: "ask-help",
      Chat: "chat",
      Profile: "profile",
    },
  },
  "Community rules": { path: "", alias: ["auth"] },
  "Request chat": "chat/:room",
  Auth: { path: "", alias: ["auth"] },
  Map: "map",
  Member: "member/:id",
  Message: "chat/:room/messages/:id",
  Report: "report/:kind/:target",
  Fulfill: "chat/:room/fulfill",
  Privacy: "privacy",
  Terms: "terms",
  "Account deletion": "account-deletion",
  Moderation: "moderation",
  "Page not found": "*",
};
const screens = {
  Main: MainTabs,
  "Request chat": Chat,
  Map: DiscoveryMap,
  Member,
  Fulfill,
  Message: Reference,
  Report,
  Moderation,
};
const titles = {
  Home: "Nearby Aid Now",
  Ask: "Ask for help",
  Chat: "Community Chat",
  Profile: "Edit profile",
  "Request chat": "Help Request Chat",
};
function Missing({ navigation }) {
  return (
    <Screen>
      <Label title>404 · Page not found</Label>
      <Action onPress={() => navigation.popToTop()}>
        Return to Nearby Aid Now
      </Action>
    </Screen>
  );
}
function Main() {
  const { token, ready } = useSelector((s) => s.session),
    q = api.useMeQuery(undefined, { skip: !token }),
    [save] = api.useSaveProfileMutation();
  useEffect(() => {
    restore().catch(() => {});
  }, []);
  const active = Boolean(token && q.data?.accepted);
  useEffect(() => {
    if (!active) return;
    const heartbeat = () => {
      if (AppState.currentState === "active") save({ heartbeat: true });
    };
    heartbeat();
    const timer = setInterval(heartbeat, 60000);
    const open = (r) => {
      const room = r?.notification.request.content.data?.room;
      if (typeof room === "string" && nav.isReady())
        nav.navigate("Request chat", { room });
    };
    const unsubscribe = listenForNotifications(open);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [active]);
  if (!ready || (token && q.isLoading)) return <BrandLoading />;
  if (token && q.isError)
    return (
      <Screen>
        <Status query={q} />
      </Screen>
    );
  const available = {
    ...(active ? screens : token ? { "Community rules": Gate } : { Auth }),
    Privacy: Legal,
    Terms: Legal,
    "Account deletion": Deletion,
    "Page not found": Missing,
  };
  return (
    <NavigationContainer
      ref={nav}
      theme={navigationTheme}
      linking={{
        prefixes: ["nearbyaidnow://"],
        config: {
          screens: Object.fromEntries(
            Object.entries(paths).filter(([name]) => name in available)
          ),
        },
      }}
    >
      <stack.Navigator
        screenOptions={{
          ...headerOptions,
          statusBarHidden: false,
          statusBarStyle: "light",
        }}
      >
        {Object.entries(available).map(([name, component]) => (
          <stack.Screen
            key={name}
            name={name}
            component={component}
            options={{
              title: titles[name] || name,
              headerShown: name !== "Main" && name !== "Map",
            }}
          />
        ))}
      </stack.Navigator>
    </NavigationContainer>
  );
}
export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar hidden={false} barStyle="light-content" />
        <Main />
      </SafeAreaProvider>
    </Provider>
  );
}
