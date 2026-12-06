import { Image, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { useAuth } from "../auth/AuthContext";
import { colors, typography } from "../theme";

type Props = {
  size: number;
  /**
   * Photo URL. Omit to use the signed-in user's profile photo.
   * Pass null when this avatar is someone else and they have no photo.
   */
  uri?: string | null;
  /** Name used for the letter fallback. Omit to use the signed-in user. */
  name?: string | null;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
};

function letterFor(name: string | null | undefined): string {
  const trimmed = name?.trim();
  if (!trimmed) return "?";
  return trimmed.charAt(0).toUpperCase();
}

/** Circular profile photo, with a letter when no photo is set. */
export function UserAvatar({
  size,
  uri,
  name,
  backgroundColor = colors.ink,
  style,
}: Props) {
  const { profile } = useAuth();
  const photo = (uri === undefined ? profile?.avatarUrl : uri)?.trim() || null;
  const initial = letterFor(name === undefined ? profile?.displayName : name);

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: "hidden",
          backgroundColor: photo ? colors.surface : backgroundColor,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={{ width: size, height: size }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text
          style={{
            fontFamily: typography.bodySemibold,
            color: colors.white,
            fontSize: Math.max(11, Math.round(size * 0.38)),
          }}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}
