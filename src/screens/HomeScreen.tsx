import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { CompositeNavigationProp } from "@react-navigation/native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageStyle,
  type StyleProp,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  fetchCommunities,
  fetchCommunityDishes,
  type ApiCommunity,
  type ApiDish,
} from "../api/communities";
import { mapApiCommunity } from "../api/mappers";
import { useCommunities } from "../api/useCommunities";
import { useAuth } from "../auth/AuthContext";
import {
  Chip,
  CircularFlag,
  HeaderIconButton,
  ScrollEdge,
  SearchBar,
  SkeletonHome,
  useScrolledEdge,
  UserAvatar,
} from "../components";
import {
  getCommunityCountryCode,
  getCommunityFlag,
} from "../data/communityFlags";
import { NYC_REGION } from "../data/mapDefaults";
import {
  communityMatchesCulture,
  CULTURE_FILTERS,
  getAffinityLabels,
  getCommunityAffinities,
  type CultureFilterId,
} from "../data/cultureFilters";
import { dishCover, neighborhoodCover } from "../data/explorePhotos";
import { IconBell } from "../icons";
import { getSavedLocationInfo } from "../lib/userLocation";
import type { MainTabParamList, RootStackParamList } from "../navigation/types";
import { colors, radii, typography } from "../theme";
import type { Community } from "../types";

/** Metro-scale radius so "nearby" means the city, not the same block. */
const NEARBY_RADIUS_METERS = 50_000;
const CARD_LIMIT = 2;

type HomeNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, "Home">,
  NativeStackNavigationProp<RootStackParamList>
>;

type FeedMode = "forYou" | "nearby" | "cuisines";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatNearbyDistance(miles: number): string {
  if (!Number.isFinite(miles) || miles < 0.1) return "Nearby";
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

function cuisineSubtitle(community: Community): string {
  const labels = getAffinityLabels(community).slice(0, 2);
  if (labels.length === 0) return community.neighborhood;
  if (labels.length === 1) return `${labels[0]} cuisine`;
  return `${labels[0]} & ${labels[1]}`;
}

function diversePick(list: Community[], limit: number): Community[] {
  const picked: Community[] = [];
  const seen = new Set<string>();
  for (const community of list) {
    const key = getCommunityAffinities(community)[0] ?? community.id;
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(community);
    if (picked.length >= limit) return picked;
  }
  for (const community of list) {
    if (picked.some((item) => item.id === community.id)) continue;
    picked.push(community);
    if (picked.length >= limit) break;
  }
  return picked;
}

function cultureLabel(id: string | undefined): string | null {
  if (!id) return null;
  return CULTURE_FILTERS.find((filter) => filter.id === id)?.label ?? null;
}

function CoverPhoto({
  uris,
  style,
}: {
  uris: Array<string | null | undefined>;
  style: StyleProp<ImageStyle>;
}) {
  const sources = uris.filter((uri): uri is string => Boolean(uri));
  const [index, setIndex] = useState(0);
  const uri = sources[index];

  if (!uri) {
    return <View style={[style, styles.coverFallback]} />;
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      onError={() => setIndex((current) => current + 1)}
    />
  );
}

export function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const { width } = useWindowDimensions();
  const { profile } = useAuth();
  const { communities, error } = useCommunities();
  const [dishes, setDishes] = useState<ApiDish[]>([]);
  const [nearby, setNearby] = useState<Community[]>([]);
  const [nearbyRaw, setNearbyRaw] = useState<ApiCommunity[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(true);
  const [mode, setMode] = useState<FeedMode>("forYou");
  const [cuisine, setCuisine] = useState<CultureFilterId | null>(null);
  const { scrolled, onScroll, scrollEventThrottle } = useScrolledEdge();

  const cardWidth = (width - 40 - 12) / 2;

  const loadNearby = useCallback(async () => {
    setNearbyLoading(true);
    try {
      const info = await getSavedLocationInfo();
      const region = info.region;

      let data = await fetchCommunities({
        near: { lat: region.latitude, lng: region.longitude },
        radiusMeters: NEARBY_RADIUS_METERS,
      });

      if (data.length === 0) {
        data = await fetchCommunities({
          near: {
            lat: NYC_REGION.latitude,
            lng: NYC_REGION.longitude,
          },
          radiusMeters: NEARBY_RADIUS_METERS,
        });
      }

      setNearbyRaw(data);
      setNearby(data.map(mapApiCommunity));
    } catch {
      setNearbyRaw([]);
      setNearby([]);
    } finally {
      setNearbyLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadNearby();
    }, [loadNearby]),
  );

  const nearbyIds = useMemo(
    () =>
      nearbyRaw
        .slice(0, 24)
        .map((community) => community.id)
        .join(","),
    [nearbyRaw],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!nearbyIds) {
        setDishes((prev) => (prev.length === 0 ? prev : []));
        return;
      }
      try {
        const ids = nearbyIds.split(",");
        const batches = await Promise.all(
          ids.map((id) => fetchCommunityDishes(id).catch(() => [])),
        );
        if (cancelled) return;
        const seen = new Set<string>();
        const picked: ApiDish[] = [];
        for (const dish of batches.flat()) {
          const key = dish.communityId ?? dish.poiId;
          const countForKey = picked.filter(
            (item) => (item.communityId ?? item.poiId) === key,
          ).length;
          if (countForKey >= 2) continue;
          if (seen.has(dish.id)) continue;
          seen.add(dish.id);
          picked.push(dish);
          if (picked.length >= 16) break;
        }
        setDishes(picked);
      } catch {
        if (!cancelled) setDishes((prev) => (prev.length === 0 ? prev : []));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [nearbyIds]);

  const pool =
    nearby.length > 0 ? nearby : nearbyLoading ? [] : communities;
  const userCultures = profile?.cultures ?? [];

  const cards = useMemo(() => {
    if (mode === "nearby") {
      return [...pool]
        .sort((a, b) => a.distanceMiles - b.distanceMiles)
        .slice(0, CARD_LIMIT);
    }
    if (mode === "cuisines") {
      const matched = cuisine
        ? pool.filter((community) =>
            communityMatchesCulture(community, cuisine),
          )
        : pool;
      return cuisine
        ? matched.slice(0, CARD_LIMIT)
        : diversePick(matched, CARD_LIMIT);
    }
    if (mode === "forYou" && userCultures.length > 0) {
      const matched = pool.filter((community) =>
        getCommunityAffinities(community).some((id) =>
          userCultures.includes(id),
        ),
      );
      if (matched.length >= 2) return diversePick(matched, CARD_LIMIT);
    }
    return diversePick(pool, CARD_LIMIT);
  }, [cuisine, mode, pool, userCultures]);

  const cuisineFilters = useMemo(() => {
    const present = new Set<CultureFilterId>();
    for (const community of pool) {
      for (const id of getCommunityAffinities(community)) present.add(id);
    }
    return CULTURE_FILTERS.filter(
      (filter) => filter.id !== "all" && present.has(filter.id),
    );
  }, [pool]);

  const feature = useMemo(() => {
    if (dishes.length === 0) return null;
    return (
      dishes.find((dish) => dish.imageUrl && dish.description) ??
      dishes.find((dish) => dish.description) ??
      dishes[0]
    );
  }, [dishes]);

  const featureCommunity = feature
    ? pool.find((community) => community.id === feature.communityId)
    : (pool.find((community) => !cards.some((card) => card.id === community.id)) ??
      cards[0] ??
      pool[0]);
  const featureCulture =
    feature?.ethnicities?.[0] ??
    (featureCommunity
      ? getCommunityAffinities(featureCommunity)[0]
      : undefined);
  const featureLabel = cultureLabel(featureCulture);
  const featureTitle = featureLabel
    ? `Try ${featureLabel} cuisine`
    : (feature?.name ?? featureCommunity?.name ?? "");
  const featureSubtitle =
    feature?.description?.trim() ||
    feature?.poiName ||
    featureCommunity?.description?.trim() ||
    (featureCommunity ? cuisineSubtitle(featureCommunity) : "");
  const showFeature = Boolean(feature || featureCommunity);

  const showSkeleton = nearbyLoading && nearby.length === 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.headerActions}>
          <HeaderIconButton
            onPress={() => navigation.navigate("Notifications")}
            style={styles.iconBtn}
            accessibilityLabel="Notifications"
          >
            <IconBell size={22} color={colors.ink} />
          </HeaderIconButton>
          <HeaderIconButton
            onPress={() =>
              navigation.navigate("MainTabs", { screen: "Profile" })
            }
            style={styles.avatar}
            accessibilityLabel="Account"
          >
            <UserAvatar size={40} />
          </HeaderIconButton>
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.subGreeting}>Ready to explore nearby?</Text>
        </View>
      </View>

      <ScrollEdge visible={scrolled} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={onScroll}
        scrollEventThrottle={scrollEventThrottle}
      >
        <SearchBar
          editable={false}
          onPress={() => navigation.navigate("Search")}
          placeholder="Search communities or an address"
        />

        <View style={styles.chips}>
          <Chip
            label="For you"
            selected={mode === "forYou"}
            onPress={() => {
              setMode("forYou");
              setCuisine(null);
            }}
          />
          <Chip
            label="Nearby"
            selected={mode === "nearby"}
            onPress={() => {
              setMode("nearby");
              setCuisine(null);
            }}
          />
          <Chip
            label="Cuisines"
            selected={mode === "cuisines"}
            onPress={() => setMode("cuisines")}
          />
        </View>

        {mode === "cuisines" && cuisineFilters.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cuisineRow}
          >
            {cuisineFilters.map((filter) => (
              <Chip
                key={filter.id}
                label={filter.label}
                size="sm"
                selected={cuisine === filter.id}
                onPress={() =>
                  setCuisine((current) =>
                    current === filter.id ? null : filter.id,
                  )
                }
              />
            ))}
          </ScrollView>
        ) : null}

        {showSkeleton ? (
          <SkeletonHome />
        ) : error && pool.length === 0 ? (
          <Text style={styles.empty}>{error}</Text>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Neighborhoods to explore</Text>
              {cards.length === 0 ? (
                <Text style={styles.empty}>
                  No neighborhoods match this yet.
                </Text>
              ) : (
                <View style={styles.grid}>
                  {cards.map((community) => {
                    const cultureId = getCommunityAffinities(community)[0];
                    return (
                      <Pressable
                        key={community.id}
                        style={[styles.card, { width: cardWidth }]}
                        onPress={() =>
                          navigation.navigate("CommunityProfile", {
                            communityId: community.id,
                          })
                        }
                      >
                        <View style={styles.cardMedia}>
                          <CoverPhoto
                            uris={[
                              community.imageUrl,
                              neighborhoodCover(cultureId),
                            ]}
                            style={styles.cardImage}
                          />
                          <View style={styles.cardFlag}>
                            <CircularFlag
                              countryCode={getCommunityCountryCode(community.id)}
                              flag={getCommunityFlag(
                                community.id,
                                community.emoji,
                              )}
                              size={32}
                            />
                          </View>
                        </View>
                        <Text style={styles.cardTitle} numberOfLines={2}>
                          {community.name}
                        </Text>
                        <Text style={styles.cardMeta} numberOfLines={1}>
                          {cuisineSubtitle(community)} ·{" "}
                          {formatNearbyDistance(community.distanceMiles)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            {showFeature ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Discover a new dish</Text>
                <Pressable
                  style={styles.feature}
                  onPress={() => {
                    if (feature) {
                      navigation.navigate("RestaurantDetail", {
                        restaurantId: feature.poiId,
                      });
                      return;
                    }
                    if (featureCommunity) {
                      navigation.navigate("CommunityProfile", {
                        communityId: featureCommunity.id,
                      });
                    }
                  }}
                >
                  <CoverPhoto
                    uris={[
                      feature?.imageUrl,
                      featureCommunity?.imageUrl,
                      dishCover(featureCulture),
                    ]}
                    style={styles.featureImage}
                  />
                  <Text style={styles.featureTitle}>{featureTitle}</Text>
                  {featureSubtitle ? (
                    <Text style={styles.featureSubtitle} numberOfLines={2}>
                      {featureSubtitle}
                    </Text>
                  ) : null}
                </Pressable>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 16,
    marginTop: 8,
    zIndex: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    zIndex: 2,
  },
  headerCopy: {
    gap: 4,
    marginTop: 12,
  },
  greeting: {
    fontFamily: typography.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  subGreeting: {
    fontFamily: typography.body,
    fontSize: 14,
    lineHeight: 18,
    color: colors.muted,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 16,
  },
  cuisineRow: {
    gap: 8,
    paddingTop: 10,
  },
  section: {
    marginTop: 28,
  },
  sectionTitle: {
    fontFamily: typography.bodyBold,
    fontSize: 22,
    letterSpacing: -0.3,
    color: colors.ink,
    marginBottom: 14,
  },
  empty: {
    fontFamily: typography.body,
    fontSize: 14,
    color: colors.muted,
    marginTop: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  card: {
    marginBottom: 6,
  },
  cardMedia: {
    marginBottom: 10,
  },
  cardImage: {
    width: "100%",
    height: 168,
    borderRadius: radii.lg,
    backgroundColor: colors.tertiary,
  },
  cardFlag: {
    position: "absolute",
    left: 8,
    bottom: 8,
  },
  cardTitle: {
    fontFamily: typography.bodySemibold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
  },
  cardMeta: {
    fontFamily: typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    marginTop: 2,
  },
  feature: {
    gap: 0,
  },
  featureImage: {
    width: "100%",
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.tertiary,
    marginBottom: 12,
  },
  featureTitle: {
    fontFamily: typography.bodySemibold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
  },
  featureSubtitle: {
    fontFamily: typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    marginTop: 4,
  },
  coverFallback: {
    backgroundColor: colors.tertiary,
  },
});
