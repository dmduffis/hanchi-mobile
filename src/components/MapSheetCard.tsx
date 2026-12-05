import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import type { FavoriteType } from "../api/favorites";
import { IconImage } from "../icons";
import { colors, radii, typography } from "../theme";
import { CircularFlag } from "./CircularFlag";
import { FavoriteHeart } from "./FavoriteHeart";
import { PriceRatingRow } from "./PriceRatingRow";

/** Shared right-edge inset so flag badge and heart share one vertical axis. */
const EDGE = 8;
/** Slot size for flag + heart so their right edges line up. */
const TRAILING_SLOT = 20;

type MapSheetCardProps = {
  width: number;
  title: string;
  priceLevel?: string | null;
  rating?: number | null;
  imageUrl?: string | null;
  countryCode?: string | null;
  flag?: string;
  onPress?: () => void;
  favoriteType?: FavoriteType;
  favoriteId?: string;
};

/**
 * Compact map carousel card: photo (flag only) + title + rating/price.
 * Favorite sits outside the main Pressable so taps aren’t swallowed.
 */
export function MapSheetCard({
  width,
  title,
  priceLevel,
  rating,
  imageUrl,
  countryCode,
  flag,
  onPress,
  favoriteType,
  favoriteId,
}: MapSheetCardProps) {
  const showFlag = Boolean(countryCode || flag);
  const showFavorite = Boolean(favoriteType && favoriteId);

  return (
    <View style={[styles.card, { width }]}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
      >
        <View style={styles.imageWrap}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imageFallback}>
              <IconImage size={22} color={colors.grayLight} />
            </View>
          )}
          {showFlag ? (
            <View style={styles.flagBadge}>
              <CircularFlag
                countryCode={countryCode}
                flag={flag}
                size={TRAILING_SLOT}
                elevated
              />
            </View>
          ) : null}
        </View>
        <View style={styles.body}>
          <View style={styles.bodyText}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <PriceRatingRow priceLevel={priceLevel} rating={rating} compact />
          </View>
          {showFavorite ? <View style={styles.heartSpacer} /> : null}
        </View>
      </Pressable>
      {showFavorite ? (
        <View style={styles.heartWrap}>
          <FavoriteHeart
            type={favoriteType!}
            targetId={favoriteId!}
            size={16}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressable: {
    flex: 1,
  },
  pressed: {
    opacity: 0.96,
  },
  imageWrap: {
    width: "100%",
    height: 80,
    backgroundColor: colors.surface,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tertiary,
  },
  flagBadge: {
    position: "absolute",
    right: EDGE,
    bottom: EDGE,
    width: TRAILING_SLOT,
    height: TRAILING_SLOT,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: EDGE,
    paddingRight: EDGE,
    paddingTop: 9,
    paddingBottom: 6,
    gap: 6,
  },
  bodyText: {
    flex: 1,
    minWidth: 0,
    gap: 0,
  },
  heartSpacer: {
    width: TRAILING_SLOT,
    height: TRAILING_SLOT,
    flexShrink: 0,
  },
  heartWrap: {
    position: "absolute",
    right: EDGE,
    bottom: 6,
    width: TRAILING_SLOT,
    height: TRAILING_SLOT,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  title: {
    fontFamily: typography.bodySemibold,
    fontSize: 14,
    color: colors.ink,
    lineHeight: 17,
    marginBottom: 0,
  },
});
