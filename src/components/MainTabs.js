import React from "react";
import { createTabs, barOptions, tabIcon } from "./tabPresentation";
import { headerOptions, tabColors } from "./navigationTheme";
import { Home } from "../screens/Home";
import { Ask } from "../screens/Discovery";
import { Chat } from "../screens/Chat";
import { Profile } from "../screens/Account";

const Tab = createTabs();
const destinations = [
  {
    name: "Home",
    title: "AasPass",
    label: "Home",
    component: Home,
    symbol: "house",
    path: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-7h-5v7H4a1 1 0 0 1-1-1z",
  },
  // {
  //   name: "Chat",
  //   title: "Community Chat",
  //   label: "Community",
  //   component: Chat,
  //   symbol: "bubble.left.and.bubble.right",
  //   path: "M21 11a8.5 8.5 0 0 1-8.8 8.5 11 11 0 0 1-4.3-.9L3 21l1.4-5A8.2 8.2 0 0 1 3 11a9 9 0 0 1 18 0z M8 10h8 M8 14h5",
  // },
  {
    name: "Ask",
    title: "Ask for help",
    label: "Ask for help",
    component: Ask,
    symbol: "plus.circle",
    path: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z M12 8v8 M8 12h8",
  },
  {
    name: "Profile",
    title: "Edit profile",
    label: "Profile",
    component: Profile,
    symbol: "person.crop.circle",
    path: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M3.5 21a8.5 8.5 0 0 1 17 0z",
  },
];
export default function MainTabs() {
  return (
    <Tab.Navigator
      backBehavior="history"
      screenOptions={{
        ...headerOptions,
        headerShown: true,
        ...barOptions,
        tabBarActiveTintColor: tabColors.selected,
        tabBarInactiveTintColor: tabColors.idle,
      }}
    >
      {destinations.map(({ name, title, label, component, ...icon }) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            title,
            tabBarLabel: label,
            tabBarAccessibilityLabel: label,
            tabBarIcon: tabIcon({ name, ...icon }),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
