import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Pressable } from "react-native-gesture-handler";

type Props = {
  onPress?: () => void;
  children: ReactNode;
  accessibilityLabel: string;
  /** Visual chrome only (size, circle, bg). Hit target stays rectangular. */
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
  disabled?: boolean;
  /** Extra padding around chrome for a larger square hit box. */
  hitPadding?: number;
};

function hitBox(style: StyleProp<ViewStyle>, hitPadding: number) {
  const flat = StyleSheet.flatten(style);
  const width = typeof flat?.width === "number" ? flat.width : 40;
  const height = typeof flat?.height === "number" ? flat.height : 40;
  return {
    width: width + hitPadding * 2,
    height: height + hitPadding * 2,
  };
}

/**
 * Header / circle actions. Uses gesture-handler Pressable (native button)
 * so taps still land in the top-right under GestureHandlerRootView + RN 0.88.
 * Circle chrome is visual-only; the hit target stays a rectangle.
 */
export function IconButton({
  onPress,
  children,
  accessibilityLabel,
  style,
  hitSlop = 10,
  disabled = false,
  hitPadding = 0,
}: Props) {
  const inactive = disabled || !onPress;
  return (
    <Pressable
      onPress={inactive ? undefined : () => onPress?.()}
      disabled={inactive}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      collapsable={false}
      style={[
        styles.hit,
        hitBox(style, hitPadding),
        inactive && styles.disabled,
      ]}
    >
      <View style={[styles.chrome, style]} pointerEvents="none">
        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    justifyContent: "center",
    alignItems: "center",
  },
  chrome: {
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  disabled: {
    opacity: 0.45,
  },
});
