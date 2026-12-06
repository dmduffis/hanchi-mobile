import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  fetchCommunity,
  fetchCommunityDishes,
  type ApiCommunityDetail,
  type ApiDish,
} from "../api/communities";
import { pointToLatLng } from "../api/geo";
import { mapApiCommunity } from "../api/mappers";
import {
  Chip,
  EnclaveDetailMap,
  FavoriteHeart,
  FavoriteThumb,
  IconButton,
  ListRow,
  PassportStampButton,
  PhotoPlaceholder,
  PriceRatingRow,
  PrimaryButton,
  ScrollEdge,
  SkeletonDetail,
  useScrolledEdge,
} from "../components";
import { getAffinityLabels } from "../data/cultureFilters";
import {
  primaryEthnicityCountryCode,
  primaryEthnicityEmoji,
} from "../data/ethnicityFlags";
import { getInsidersForCommunity } from "../data/mockCommunities";
import { IconArrowLeft, IconArrowsMaximize, IconMap } from "../icons";
import { displayDescription, displayNeighborhood } from "../lib/communityCopy";
import { toUserFacingError } from "../lib/userFacingError";
import type { RootStackParamList } from "../navigation/types";
import { colors, radii, typography } from "../theme";
import type { CommunityProfileTab } from "../types";

const TABS: CommunityProfileTab[] = ["About", "Food", "Insiders"];

const STORY_TEASER_CHARS = 160;

function ethnicityLabel(id: string): string {
  return id
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function teaserDescription(text: string): {
  teaser: string;
  truncated: boolean;
} {
  const trimmed = text.trim();
  if (trimmed.length <= STORY_TEASER_CHARS) {
    return { teaser: trimmed, truncated: false };
  }
  const slice = trimmed.slice(0, STORY_TEASER_CHARS);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 80 ? slice.slice(0, lastSpace) : slice;
  return { teaser: cut.trimEnd(), truncated: true };
}

export function CommunityProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, "CommunityProfile">>();
  const communityId = route.params.communityId;
  const { scrolled, onScroll, scrollEventThrottle } = useScrolledEdge();

  const [tab, setTab] = useState<CommunityProfileTab>(
    route.params.initialTab ?? "About",
  );
  const [detail, setDetail] = useState<ApiCommunityDetail | null>(null);
  const [dishes, setDishes] = useState<ApiDish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ethnicityFilter, setEthnicityFilter] = useState<string | null>(null);
  const [storyOpen, setStoryOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      setEthnicityFilter(null);
      setStoryOpen(false);
      try {
        const [community, communityDishes] = await Promise.all([
          fetchCommunity(communityId),
          fetchCommunityDishes(communityId),
        ]);
        if (cancelled) return;
        setDetail(community);
        setDishes(communityDishes);
      } catch (err) {
        if (!cancelled) {
          setError(toUserFacingError(err, "Failed to load"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [communityId]);

  const community = detail ? mapApiCommunity(detail) : null;
  const pois = detail?.pois ?? [];
  const insiders = useMemo(
    () => getInsidersForCommunity(communityId),
    [communityId],
  );

  const dishesByPoi = useMemo(() => {
    const map = new Map<string, ApiDish[]>();
    dishes.forEach((d) => {
      const list = map.get(d.poiId) ?? [];
      list.push(d);
      map.set(d.poiId, list);
    });
    return map;
  }, [dishes]);

  const ethnicityOptions = useMemo(() => {
    const counts = new Map<string, number>();
    pois.forEach((p) => {
      (p.ethnicities ?? []).forEach((id) => {
        counts.set(id, (counts.get(id) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id]) => id);
  }, [pois]);

  const visiblePois = useMemo(() => {
    if (!ethnicityFilter) return pois;
    return pois.filter((p) => (p.ethnicities ?? []).includes(ethnicityFilter));
  }, [pois, ethnicityFilter]);

  const aboutTags = useMemo(() => {
    if (!community) return [];
    const cultures = getAffinityLabels(community)
      .map((label) => label.trim())
      .filter((label) => label && label.toLowerCase() !== "all")
      .slice(0, 2);
    const tags =
      cultures.length > 0
        ? cultures
        : ethnicityOptions[0]
          ? [ethnicityLabel(ethnicityOptions[0])]
          : [];
    if (!tags.some((tag) => tag.toLowerCase() === "food & culture")) {
      tags.push("Food & culture");
    }
    return tags;
  }, [community, ethnicityOptions]);

  const dishesToTry = useMemo(() => {
    const ranked = [...dishes].sort((a, b) => {
      const aHasImage = a.imageUrl ? 1 : 0;
      const bHasImage = b.imageUrl ? 1 : 0;
      return bHasImage - aHasImage;
    });
    const seen = new Set<string>();
    const picked: ApiDish[] = [];
    for (const dish of ranked) {
      const key = dish.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      picked.push(dish);
      if (picked.length === 2) break;
    }
    return picked;
  }, [dishes]);

  const mapCentroid = useMemo(() => {
    if (!community) return null;
    if (
      !Number.isFinite(community.latitude) ||
      !Number.isFinite(community.longitude)
    ) {
      return null;
    }
    return {
      latitude: community.latitude,
      longitude: community.longitude,
    };
  }, [community?.latitude, community?.longitude]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <SkeletonDetail />
      </SafeAreaView>
    );
  }

  if (error || !community || !detail) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]} edges={["top"]}>
        <Text style={styles.body}>{error ?? "Community not found"}</Text>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{ marginTop: 16 }}
        >
          <Text style={styles.savePromptText}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const about = displayDescription(community.description);
  const { teaser, truncated } = teaserDescription(about);
  const pullQuote = community.pullQuote.trim();
  const canExpandStory = truncated || Boolean(pullQuote);
  const aboutShown = !about
    ? ""
    : storyOpen || !truncated
      ? about
      : `${teaser}…`;
  const showKnow = Boolean(about) || Boolean(pullQuote);
  const showTry = dishesToTry.length > 0;
  const canExploreMap =
    visiblePois.some((p) => pointToLatLng(p.location) != null) ||
    mapCentroid != null;

  const openOnMap = () => {
    const restaurantCoords = visiblePois
      .map((p) => pointToLatLng(p.location))
      .filter(
        (c): c is { latitude: number; longitude: number } => c != null,
      );
    const center = mapCentroid ??
      restaurantCoords[0] ?? {
        latitude: community.latitude,
        longitude: community.longitude,
      };
    if (
      !Number.isFinite(center.latitude) ||
      !Number.isFinite(center.longitude)
    ) {
      return;
    }
    navigation.navigate("MainTabs", {
      screen: "Map",
      params: {
        expandRestaurants: {
          communityId: community.id,
          communityName: community.name,
          latitude: center.latitude,
          longitude: center.longitude,
          restaurantCoords,
        },
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.nav}>
        <IconButton
          onPress={() => navigation.goBack()}
          accessibilityLabel="Go back"
          style={styles.backBtn}
          hitSlop={12}
        >
          <IconArrowLeft size={24} color={colors.ink} />
        </IconButton>
        <View style={styles.navActions}>
          <FavoriteHeart type="community" targetId={community.id} size={20} />
          <PassportStampButton communityId={community.id} size={20} compact />
        </View>
      </View>

      <ScrollEdge visible={scrolled} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={scrollEventThrottle}
      >
        {community.imageUrl ? (
          <View style={styles.hero}>
            <Image
              source={{ uri: community.imageUrl }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          </View>
        ) : null}
        <View style={styles.titleBlock}>
          <Text style={styles.name}>{community.name}</Text>
          {displayNeighborhood(
            community.name,
            community.neighborhood,
            community.heritage,
          ) ? (
            <Text style={styles.neighborhood}>
              {displayNeighborhood(
                community.name,
                community.neighborhood,
                community.heritage,
              )}
            </Text>
          ) : null}
          {aboutTags.length > 0 ? (
            <View style={styles.tagRow}>
              {aboutTags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagLabel}>{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.tabBar}>
          {TABS.map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, tab === t && styles.tabActive]}
            >
              <Text
                style={[styles.tabLabel, tab === t && styles.tabLabelActive]}
              >
                {t}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === "About" && (
          <View style={styles.tabContent}>
            {showKnow ? (
              <View>
                <Text style={styles.aboutHeading}>
                  Get to know {community.name}
                </Text>
                {aboutShown ? (
                  <Text style={styles.body}>{aboutShown}</Text>
                ) : null}
                {canExpandStory && !storyOpen ? (
                  <Pressable
                    onPress={() => setStoryOpen(true)}
                    hitSlop={8}
                    style={styles.storyLink}
                    accessibilityRole="button"
                    accessibilityLabel="Read the neighborhood story"
                  >
                    <Text style={styles.storyLinkText}>
                      Read the neighborhood story
                    </Text>
                  </Pressable>
                ) : null}
                {storyOpen && pullQuote ? (
                  <View style={styles.quote}>
                    <Text style={styles.quoteText}>“{pullQuote}”</Text>
                    {community.pullQuoteAuthor ? (
                      <Text style={styles.quoteAuthor}>
                        {community.pullQuoteAuthor}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}

            {showTry ? (
              <View>
                {showKnow ? <View style={styles.sectionRule} /> : null}
                <Text style={styles.aboutHeading}>What to try</Text>
                <View style={styles.tryRow}>
                  {dishesToTry.map((dish) => (
                    <Pressable
                      key={dish.id}
                      style={[
                        styles.tryCard,
                        dishesToTry.length === 1 && styles.tryCardSingle,
                      ]}
                      onPress={() =>
                        navigation.navigate("RestaurantDetail", {
                          restaurantId: dish.poiId,
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={dish.name}
                    >
                      <View style={styles.tryImageWrap}>
                        {dish.imageUrl ? (
                          <Image
                            source={{ uri: dish.imageUrl }}
                            style={styles.tryImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <PhotoPlaceholder
                            height={132}
                            style={styles.tryImage}
                          />
                        )}
                      </View>
                      <Text style={styles.tryCaption} numberOfLines={2}>
                        {dish.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {canExploreMap ? (
              <PrimaryButton
                label="Explore on map"
                icon={<IconMap size={18} color={colors.white} />}
                onPress={openOnMap}
                style={styles.mapCta}
              />
            ) : null}

            {!showKnow && !showTry && !canExploreMap ? (
              <Text style={styles.body}>
                No story for this neighborhood yet.
              </Text>
            ) : null}
          </View>
        )}

        {tab === "Food" && (
          <View style={styles.tabContent}>
            {visiblePois.some((p) => pointToLatLng(p.location)) ||
            mapCentroid ? (
              <View style={styles.mapWrap}>
                <EnclaveDetailMap
                  key={`${community.id}|${visiblePois.map((p) => p.id).join(",")}`}
                  centroid={mapCentroid}
                  pois={visiblePois}
                  onPoiPress={(restaurantId) =>
                    navigation.navigate("RestaurantDetail", { restaurantId })
                  }
                  height={160}
                />
                <Pressable
                  style={styles.expandBtn}
                  onPress={openOnMap}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Show restaurants on map"
                >
                  <IconArrowsMaximize size={16} color={colors.forest} />
                </Pressable>
              </View>
            ) : null}
            <Text style={styles.sectionTitle}>
              {pois.length > 0
                ? `${visiblePois.length}${
                    ethnicityFilter ? ` of ${pois.length}` : ""
                  } restaurant${visiblePois.length === 1 ? "" : "s"}`
                : "Restaurants"}
            </Text>
            {dishes.length > 0 ? (
              <Text style={styles.foodIntro}>
                {dishes.length} dish{dishes.length === 1 ? "" : "es"} to try
              </Text>
            ) : null}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              <Chip
                label="All"
                selected={ethnicityFilter === null}
                onPress={() => setEthnicityFilter(null)}
              />
              {ethnicityOptions.map((id) => (
                <Chip
                  key={id}
                  label={ethnicityLabel(id)}
                  selected={ethnicityFilter === id}
                  onPress={() =>
                    setEthnicityFilter(id === ethnicityFilter ? null : id)
                  }
                />
              ))}
            </ScrollView>

            {visiblePois.length === 0 ? (
              <Text style={styles.body}>No places match this filter.</Text>
            ) : (
              visiblePois.map((poi) => {
                const poiDishes = dishesByPoi.get(poi.id) ?? [];
                return (
                  <View key={poi.id} style={styles.restaurantBlock}>
                    <ListRow
                      leading={
                        <FavoriteThumb
                          kind="restaurant"
                          imageUrl={poi.imageUrl}
                          countryCode={primaryEthnicityCountryCode(
                            poi.ethnicities,
                          )}
                          flag={primaryEthnicityEmoji(poi.ethnicities)}
                          size={56}
                        />
                      }
                      title={poi.name}
                      onPress={() =>
                        navigation.navigate("RestaurantDetail", {
                          restaurantId: poi.id,
                        })
                      }
                      belowElement={
                        <View>
                          <PriceRatingRow
                            priceLevel={poi.priceLevel}
                            rating={poi.rating}
                            compact
                          />
                          {poi.category ? (
                            <Text
                              style={styles.restaurantPlaceType}
                              numberOfLines={1}
                            >
                              {poi.category}
                            </Text>
                          ) : null}
                        </View>
                      }
                      rightElement={
                        <FavoriteHeart
                          type="restaurant"
                          targetId={poi.id}
                          size={16}
                          circled
                        />
                      }
                    />
                    {poiDishes.map((dish) => (
                      <ListRow
                        key={dish.id}
                        leading={
                          <FavoriteThumb
                            kind="dish"
                            imageUrl={dish.imageUrl}
                            countryCode={primaryEthnicityCountryCode(
                              dish.ethnicities?.length
                                ? dish.ethnicities
                                : poi.ethnicities,
                            )}
                            flag={primaryEthnicityEmoji(
                              dish.ethnicities?.length
                                ? dish.ethnicities
                                : poi.ethnicities,
                            )}
                            size={44}
                          />
                        }
                        title={dish.name}
                        subtitle={dish.description ?? undefined}
                        showChevron={false}
                        rightAlign="top"
                        onPress={() =>
                          navigation.navigate("RestaurantDetail", {
                            restaurantId: poi.id,
                          })
                        }
                        rightElement={
                          <FavoriteHeart
                            type="dish"
                            targetId={dish.id}
                            size={16}
                            circled
                          />
                        }
                      />
                    ))}
                  </View>
                );
              })
            )}
          </View>
        )}

        {tab === "Insiders" && (
          <View style={styles.tabContent}>
            {insiders.length === 0 ? (
              <Text style={styles.body}>
                No insider notes yet for this community.
              </Text>
            ) : (
              insiders.map((insider) => (
                <View key={insider.id} style={styles.insiderCard}>
                  <Text style={styles.insiderQuote}>"{insider.quote}"</Text>
                  <Text style={styles.insiderMeta}>
                    {insider.author} · {insider.role}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 12,
    minHeight: 48,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  navActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingHorizontal: 10,
    backgroundColor: colors.white,
    borderRadius: radii.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },

  scroll: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 40,
  },
  hero: {
    height: 180,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    overflow: "hidden",
    marginBottom: 16,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  titleBlock: {
    marginBottom: 20,
  },
  name: {
    fontFamily: typography.display,
    fontSize: 24,
    lineHeight: 28,
    color: colors.ink,
  },
  neighborhood: {
    fontFamily: typography.body,
    fontSize: 14,
    color: colors.gray,
    marginTop: 4,
  },
  tabBar: {
    flexDirection: "row",
    marginTop: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.forest,
  },
  tabLabel: {
    fontFamily: typography.bodyMedium,
    fontSize: 14,
    color: colors.gray,
  },
  tabLabelActive: {
    color: colors.forest,
    fontFamily: typography.bodySemibold,
  },
  tabContent: {
    paddingTop: 20,
  },
  mapWrap: {
    marginBottom: 18,
  },
  expandBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  sectionTitle: {
    fontFamily: typography.display,
    fontSize: 18,
    color: colors.ink,
    marginBottom: 8,
  },
  body: {
    fontFamily: typography.body,
    fontSize: 15,
    color: colors.ink,
    lineHeight: 24,
  },
  quote: {
    marginTop: 20,
    padding: 16,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
  },
  quoteText: {
    fontFamily: typography.display,
    fontSize: 17,
    color: colors.ink,
    lineHeight: 26,
  },
  quoteAuthor: {
    fontFamily: typography.body,
    fontSize: 13,
    color: colors.gray,
    marginTop: 10,
  },
  savePrompt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    paddingVertical: 12,
  },
  savePromptText: {
    fontFamily: typography.bodyMedium,
    fontSize: 14,
    color: colors.forest,
  },
  chipRow: {
    gap: 8,
    marginBottom: 12,
  },
  foodIntro: {
    fontFamily: typography.bodyMedium,
    fontSize: 13,
    color: colors.gray,
    marginBottom: 12,
  },
  restaurantBlock: {
    marginBottom: 20,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  restaurantPlaceType: {
    fontFamily: typography.body,
    fontSize: 12,
    color: colors.gray,
    marginTop: 3,
  },
  insiderCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  insiderQuote: {
    fontFamily: typography.body,
    fontSize: 15,
    color: colors.ink,
    lineHeight: 22,
  },
  insiderMeta: {
    fontFamily: typography.bodyMedium,
    fontSize: 12,
    color: colors.gray,
    marginTop: 10,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  tag: {
    backgroundColor: colors.tertiary,
    borderRadius: radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagLabel: {
    fontFamily: typography.bodyMedium,
    fontSize: 13,
    color: colors.ink,
  },
  sectionRule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: 20,
  },
  aboutHeading: {
    fontFamily: typography.display,
    fontSize: 20,
    lineHeight: 26,
    color: colors.ink,
    marginBottom: 8,
  },
  storyLink: {
    marginTop: 12,
    alignSelf: "flex-start",
  },
  storyLinkText: {
    fontFamily: typography.bodySemibold,
    fontSize: 15,
    color: colors.ink,
  },
  tryRow: {
    flexDirection: "row",
    gap: 12,
  },
  tryCard: {
    flex: 1,
  },
  tryCardSingle: {
    flexGrow: 0,
    flexBasis: "48%",
    maxWidth: "48%",
  },
  tryImageWrap: {
    height: 132,
    borderRadius: radii.lg,
    overflow: "hidden",
    backgroundColor: colors.tertiary,
  },
  tryImage: {
    width: "100%",
    height: "100%",
  },
  tryCaption: {
    fontFamily: typography.bodyMedium,
    fontSize: 14,
    lineHeight: 18,
    color: colors.ink,
    marginTop: 8,
  },
  mapCta: {
    marginTop: 22,
  },
});
