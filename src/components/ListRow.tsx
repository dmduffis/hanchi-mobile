import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { IconChevronRight } from "../icons";
import { colors, listTitle, typography } from "../theme";

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Emoji / text thumbnail (ignored when `leading` is set). */
  thumbnail?: string;
  /** Custom leading node — e.g. CircularFlag. */
  leading?: React.ReactNode;
  onPress?: () => void;
  /** Trailing control (e.g. heart). */
  rightElement?: React.ReactNode;
  /** Renders under title/subtitle (e.g. price badge). */
  belowElement?: React.ReactNode;
  /** Vertical alignment for the trailing slot. */
  rightAlign?: "center" | "top";
  showChevron?: boolean;
};

export function ListRow({
  title,
  subtitle,
  thumbnail,
  leading,
  onPress,
  rightElement,
  belowElement,
  rightAlign = "center",
  showChevron = true,
}: ListRowProps) {
  const body = (
    <>
      {leading ? (
        <View style={styles.leading}>{leading}</View>
      ) : thumbnail ? (
        <View style={styles.thumb}>
          <Text style={styles.thumbText}>{thumbnail}</Text>
        </View>
      ) : null}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        {belowElement ? <View style={styles.below}>{belowElement}</View> : null}
      </View>
    </>
  );

  return (
    <View style={[styles.row, rightAlign === "top" && styles.rowTop]}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        >
          {body}
        </Pressable>
      ) : (
        <View style={styles.main}>{body}</View>
      )}
      {rightElement || (showChevron && onPress) ? (
        <View
          style={[styles.trailing, rightAlign === "top" && styles.trailingTop]}
        >
          {rightElement}
          {showChevron && onPress ? (
            <IconChevronRight size={18} color={colors.grayLight} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 12,
  },
  rowTop: {
    alignItems: "flex-start",
  },
  main: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.7,
  },
  leading: {
    alignItems: "center",
    justifyContent: "center",
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  thumbText: {
    fontSize: 24,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...listTitle,
    lineHeight: 20,
  },
  subtitle: {
    fontFamily: typography.monoRegular,
    fontSize: 11,
    color: colors.mutedLight,
    marginTop: 2,
  },
  below: {
    marginTop: 1,
    alignSelf: "flex-start",
  },
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
    zIndex: 2,
  },
  trailingTop: {
    marginTop: 2,
  },
});
