import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";

import { fetchUserStamps, toggleStamp } from "../api/stamps";
import { colors } from "../theme";
import { IconButton } from "./IconButton";
import { PostageStampIcon } from "./stamp/PostageStampIcon";

type PassportStampButtonProps = {
  communityId: string;
  size?: number;
  /** Shrink chrome for dense headers (hit target stays usable). */
  compact?: boolean;
  initialStamped?: boolean;
  onStampedChange?: (stamped: boolean) => void;
};

export function PassportStampButton({
  communityId,
  size = 22,
  compact = false,
  initialStamped,
  onStampedChange,
}: PassportStampButtonProps) {
  const [stamped, setStamped] = useState(initialStamped ?? false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialStamped !== undefined) {
      setStamped(initialStamped);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const list = await fetchUserStamps();
        if (cancelled) return;
        setStamped(list.some((s) => s.communityId === communityId));
      } catch {
        if (!cancelled) setStamped(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [communityId, initialStamped]);

  const onPress = useCallback(async () => {
    if (busy) return;
    const next = !stamped;
    setBusy(true);
    setStamped(next);
    onStampedChange?.(next);
    try {
      const result = await toggleStamp(communityId);
      setStamped(result.stamped);
      onStampedChange?.(result.stamped);
    } catch {
      setStamped(!next);
      onStampedChange?.(!next);
    } finally {
      setBusy(false);
    }
  }, [busy, stamped, communityId, onStampedChange]);

  const box = compact ? 32 : 40;

  return (
    <IconButton
      onPress={onPress}
      disabled={busy}
      hitSlop={compact ? 8 : 10}
      accessibilityLabel={stamped ? "Remove stamp" : "Stamp place"}
      style={[styles.chrome, { width: box, height: box }]}
    >
      <PostageStampIcon
        size={size}
        color={stamped ? colors.gold : colors.grayLight}
      />
    </IconButton>
  );
}

const styles = StyleSheet.create({
  chrome: {
    backgroundColor: "transparent",
  },
});
