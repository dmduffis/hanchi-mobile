import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { colors } from "../theme";

type Props = {
  visible: boolean;
  children: ReactNode;
};

/**
 * Full-screen sheet without RN Modal (Modal/pageSheet is unreliable in this
 * Expo + tabs setup). Renders as an absolute layer over the current screen.
 */
export function ScreenOverlay({ visible, children }: Props) {
  if (!visible) return null;
  return (
    <View
      style={styles.overlay}
      accessibilityViewIsModal
      importantForAccessibility="yes"
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    zIndex: 1000,
    elevation: 1000,
  },
});
