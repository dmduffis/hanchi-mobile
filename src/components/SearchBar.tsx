import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { IconSearch, IconX } from "../icons";
import { colors, radii, typography } from "../theme";

type SearchBarProps = {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  onFocus?: () => void;
  onPress?: () => void;
  /** Clears the displayed value without opening search. */
  onClear?: () => void;
  editable?: boolean;
  autoFocus?: boolean;
  /** White fill + shadow for sitting on the map basemap. */
  elevated?: boolean;
  /** Second line under the placeholder, for the non-editable press target. */
  hint?: string;
};

export function SearchBar({
  placeholder = "Search communities, dishes…",
  value,
  onChangeText,
  onFocus,
  onPress,
  onClear,
  editable = true,
  autoFocus = false,
  elevated = false,
  hint,
}: SearchBarProps) {
  const shell = [styles.container, elevated && styles.containerElevated];

  if (onPress && !editable) {
    const label = value?.trim();
    return (
      <View style={shell}>
        <Pressable
          onPress={onPress}
          style={styles.pressFill}
          accessibilityRole="button"
          accessibilityLabel={label || placeholder}
        >
          <IconSearch size={18} color={colors.gray} />
          <View style={styles.copy}>
            <Text
              style={[
                label ? styles.valueText : styles.placeholder,
                !label && hint ? styles.placeholderLead : null,
              ]}
              numberOfLines={1}
            >
              {label || placeholder}
            </Text>
            {!label && hint ? (
              <Text style={styles.hint} numberOfLines={1}>
                {hint}
              </Text>
            ) : null}
          </View>
        </Pressable>
        {label && onClear ? (
          <Pressable
            onPress={onClear}
            hitSlop={8}
            accessibilityLabel="Clear search"
          >
            <IconX size={18} color={colors.grayLight} />
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={shell}>
      <IconSearch size={18} color={colors.gray} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.grayLight}
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        autoFocus={autoFocus}
        returnKeyType="search"
        clearButtonMode="never"
      />
      {value && onChangeText ? (
        <Pressable
          onPress={() => onChangeText("")}
          hitSlop={8}
          accessibilityLabel="Clear search"
        >
          <IconX size={18} color={colors.grayLight} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  containerElevated: {
    backgroundColor: colors.white,
    borderColor: colors.border,
  },
  pressFill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  input: {
    flex: 1,
    fontFamily: typography.body,
    fontSize: 15,
    color: colors.ink,
    padding: 0,
  },
  placeholder: {
    fontFamily: typography.body,
    fontSize: 15,
    color: colors.mutedLight,
  },
  placeholderLead: {
    color: colors.ink,
    fontFamily: typography.bodyMedium,
  },
  hint: {
    fontFamily: typography.body,
    fontSize: 13,
    color: colors.mutedLight,
  },
  valueText: {
    fontFamily: typography.body,
    fontSize: 15,
    color: colors.ink,
  },
});
