import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated } from "react-native";

export function useChatMotion() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    const update = (reduced) => {
      if (alive) setEnabled(!reduced);
    };
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      update,
    );
    AccessibilityInfo.isReduceMotionEnabled()
      .then(update)
      .catch(() => {});
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return enabled;
}
export function Reveal({ enabled, children }) {
  const progress = useRef(new Animated.Value(enabled ? 0 : 1)).current;
  useEffect(() => {
    if (!enabled) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 170,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, progress]);
  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [4, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
