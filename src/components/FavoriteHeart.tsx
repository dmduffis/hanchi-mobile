import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";

import {
  getMembership,
  listMyCollections,
  smartSave,
  type FavoriteType,
} from "../api/collections";
import { IconBookmark, IconBookmarkFilled } from "../icons";
import { colors } from "../theme";
import { IconButton } from "./IconButton";
import { useSaveSheet } from "./SaveSheetHost";
import { SaveToCollectionSheet } from "./SaveToCollectionSheet";

type FavoriteHeartProps = {
  type: FavoriteType;
  targetId: string;
  size?: number;
  /** Outline circle around the control. */
  circled?: boolean;
  /** When provided, skips the initial membership fetch. */
  initialFavorited?: boolean;
  /** Fires after a successful toggle / sheet save. */
  onFavoritedChange?: (favorited: boolean) => void;
};

/**
 * Save control for places/dishes.
 * 0–1 collections: quick toggle on that list.
 * 2+ collections: opens Save to Collection sheet.
 */
export function FavoriteHeart({
  type,
  targetId,
  size = 22,
  circled = false,
  initialFavorited,
  onFavoritedChange,
}: FavoriteHeartProps) {
  const [saved, setSaved] = useState(initialFavorited ?? false);
  const [busy, setBusy] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const saveSheet = useSaveSheet();
  const busyRef = useRef(false);
  const savedRef = useRef(saved);
  savedRef.current = saved;

  useEffect(() => {
    if (initialFavorited !== undefined) {
      setSaved(initialFavorited);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const membership = await getMembership(type, targetId);
        if (!cancelled) setSaved(membership.saved);
      } catch {
        // Keep current icon on load errors.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [type, targetId, initialFavorited]);

  const onPress = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const previous = savedRef.current;
    try {
      const lists = await listMyCollections().catch(() => [] as const);
      if (lists.length >= 2) {
        const onSaved = (next: boolean) => {
          setSaved(next);
          onFavoritedChange?.(next);
        };
        if (saveSheet) {
          saveSheet.open({ type, targetId, onSaved });
        } else {
          setSheetOpen(true);
        }
        return;
      }

      const next = !previous;
      setSaved(next);
      onFavoritedChange?.(next);

      const result = await smartSave(type, targetId);
      if (result.needsPicker) {
        setSaved(previous);
        onFavoritedChange?.(previous);
        const onSaved = (next: boolean) => {
          setSaved(next);
          onFavoritedChange?.(next);
        };
        if (saveSheet) {
          saveSheet.open({ type, targetId, onSaved });
        } else {
          setSheetOpen(true);
        }
        return;
      }
      setSaved(result.saved);
      onFavoritedChange?.(result.saved);
    } catch {
      setSaved(previous);
      onFavoritedChange?.(previous);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [type, targetId, onFavoritedChange, saveSheet]);

  const diameter = Math.max(size + (circled ? 16 : 12), circled ? 36 : 32);

  return (
    <>
      <IconButton
        onPress={onPress}
        disabled={busy}
        hitSlop={10}
        accessibilityLabel={saved ? "Saved. Manage collections" : "Save"}
        style={[
          styles.chrome,
          circled && styles.circled,
          { width: diameter, height: diameter, borderRadius: diameter / 2 },
        ]}
      >
        {saved ? (
          <IconBookmarkFilled size={size} color={colors.ink} />
        ) : (
          <IconBookmark size={size} color={colors.grayLight} />
        )}
      </IconButton>
      {saveSheet ? null : (
        <SaveToCollectionSheet
          visible={sheetOpen}
          type={type}
          targetId={targetId}
          onClose={() => setSheetOpen(false)}
          onSaved={(next) => {
            setSaved(next);
            onFavoritedChange?.(next);
          }}
        />
      )}
    </>
  );
}

/** @deprecated Alias — same as FavoriteHeart */
export const SaveControl = FavoriteHeart;

const styles = StyleSheet.create({
  chrome: {
    backgroundColor: "transparent",
  },
  circled: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
});
