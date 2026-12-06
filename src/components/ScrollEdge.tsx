import { useCallback, useState } from "react";
import {
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { colors } from "../theme";

/**
 * Hairline under a sticky header that shares the page background.
 * Hidden at rest, visible once the content has moved.
 */
export function useScrolledEdge() {
  const [scrolled, setScrolled] = useState(false);
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = event.nativeEvent.contentOffset.y > 1;
      setScrolled((current) => (current === next ? current : next));
    },
    [],
  );
  return { scrolled, onScroll, scrollEventThrottle: 16 as const };
}

export function ScrollEdge({ visible }: { visible: boolean }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.line, visible ? styles.lineOn : null]}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "transparent",
  },
  lineOn: {
    backgroundColor: colors.border,
  },
});
