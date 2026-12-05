import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import { IconButton } from "./IconButton";

type Props = {
  onPress: () => void;
  children: ReactNode;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
};

/** Header / tab chrome actions — delegates to IconButton. */
export function HeaderIconButton({
  onPress,
  children,
  accessibilityLabel,
  style,
  hitSlop = 12,
}: Props) {
  return (
    <IconButton
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={style}
      hitSlop={hitSlop}
    >
      {children}
    </IconButton>
  );
}
