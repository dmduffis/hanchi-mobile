import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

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

/**
 * SDK 58 / RN 0.88-safe icon control.
 * - Square Pressable owns the gesture
 * - Circle / filled chrome is an inner View with pointerEvents="none"
 * - Never nest inside another Pressable that also needs the same tap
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
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.hit,
        hitPadding > 0 && { padding: hitPadding },
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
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
  pressed: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.45,
  },
});
