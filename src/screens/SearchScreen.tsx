import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchCommunities, type ApiCommunity } from "../api/communities";
import { pointToLatLng } from "../api/geo";
import { searchAll, type ApiSearchResults } from "../api/search";
import { CircularFlag } from "../components/CircularFlag";
import { ScrollEdge, useScrolledEdge } from "../components/ScrollEdge";
import {
  getCommunityCountryCode,
  getCommunityFlag,
} from "../data/communityFlags";
import {
  IconDish,
  IconMapPin,
  IconNavigation,
  IconSearch,
  IconToolsKitchen2,
  IconUsers,
  IconX,
  type Icon,
} from "../icons";
import { looksLikeAddress, resolveAddress } from "../lib/geocodeAddress";
import { distanceMeters, resolveMapRegion } from "../lib/userLocation";
import type { MainTabParamList, RootStackParamList } from "../navigation/types";
import { colors, typography } from "../theme";

const CANVAS = "#F0F0F0";

type TabId = "community" | "restaurant" | "dish";
type SuggestionKind = TabId | "address";

type Origin = { latitude: number; longitude: number };

type Selection =
  | { type: "nearby" }
  | { type: "community"; id: string; name: string }
  | { type: "restaurant"; id: string; name: string }
  | { type: "dish"; restaurantId: string; name: string }
  | {
      type: "address";
      label: string;
      latitude: number;
      longitude: number;
    };

type Hit = {
  key: string;
  kind: SuggestionKind;
  id: string;
  title: string;
  subtitle: string;
  distanceMeters: number | null;
  restaurantId?: string;
  emoji?: string | null;
  latitude?: number;
  longitude?: number;
};

const TABS: { id: TabId; label: string; icon: Icon }[] = [
  { id: "community", label: "Communities", icon: IconUsers },
  { id: "restaurant", label: "Restaurants", icon: IconToolsKitchen2 },
  { id: "dish", label: "Dishes", icon: IconDish },
];

const FIELD_PLACEHOLDER = "Dish, neighborhood, or address";

const KIND_TONE: Record<SuggestionKind, { bg: string; fg: string }> = {
  community: { bg: "#E7F2EC", fg: "#2F6B4F" },
  restaurant: { bg: "#FBF3E0", fg: "#8A6210" },
  dish: { bg: "#FDEFE3", fg: "#C24B2A" },
  address: { bg: "#FDECEC", fg: "#C24B2A" },
};

function selectionLabel(selection: Selection): string {
  switch (selection.type) {
    case "nearby":
      return "Nearby";
    case "community":
    case "restaurant":
    case "dish":
      return selection.name;
    case "address":
      return selection.label;
  }
}

function formatDistance(meters: number | null | undefined): string | null {
  if (meters == null || !Number.isFinite(meters)) return null;
  const miles = meters / 1609.344;
  if (miles < 0.1) return "Nearby";
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

function metersAway(
  origin: Origin | null,
  latitude?: number | null,
  longitude?: number | null,
  apiDistance?: number | null,
): number | null {
  if (apiDistance != null && Number.isFinite(apiDistance)) return apiDistance;
  if (
    !origin ||
    latitude == null ||
    longitude == null ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }
  return distanceMeters(
    origin.latitude,
    origin.longitude,
    latitude,
    longitude,
  );
}

function byDistance(a: Hit, b: Hit): number {
  if (a.distanceMeters == null && b.distanceMeters == null) return 0;
  if (a.distanceMeters == null) return 1;
  if (b.distanceMeters == null) return -1;
  return a.distanceMeters - b.distanceMeters;
}

/** Keep the closest rows, and always leave room for a resolved address. */
function takeClosest(items: Hit[], address: Hit | null, limit: number): Hit[] {
  const sorted = [...items, ...(address ? [address] : [])].sort(byDistance);
  const top = sorted.slice(0, limit);
  if (address && !top.some((hit) => hit.kind === "address")) {
    return [...top.slice(0, Math.max(limit - 1, 0)), address].sort(byDistance);
  }
  return top;
}

function detailLine(
  parts: (string | null | undefined)[],
  meters: number | null,
): string {
  const text = [...parts, formatDistance(meters)].filter(Boolean).join(" · ");
  return text || "Nearby";
}

function suggestionSubtitle(community: ApiCommunity): string {
  const where = [community.neighborhood, community.city]
    .filter(Boolean)
    .join(", ");
  return detailLine([where], community.distanceMeters ?? null);
}

function hitsFromSearch(data: ApiSearchResults, origin: Origin | null): Hit[] {
  const poiById = new Map(data.pois.map((poi) => [poi.id, poi]));
  const communityById = new Map(
    data.communities.map((community) => [community.id, community]),
  );

  const communities: Hit[] = data.communities.map((community) => {
    const meters = metersAway(
      origin,
      community.latitude,
      community.longitude,
      community.distanceMeters,
    );
    return {
      key: `c-${community.id}`,
      kind: "community",
      id: community.id,
      title: community.name,
      subtitle: detailLine(
        [[community.neighborhood, community.city].filter(Boolean).join(", ")],
        meters,
      ),
      distanceMeters: meters,
      emoji: community.heroEmoji,
      latitude: community.latitude ?? undefined,
      longitude: community.longitude ?? undefined,
    };
  });

  const restaurants: Hit[] = data.pois.map((poi) => {
    const coord = pointToLatLng(poi.location);
    const meters = metersAway(
      origin,
      coord?.latitude,
      coord?.longitude,
      poi.distanceMeters,
    );
    return {
      key: `r-${poi.id}`,
      kind: "restaurant",
      id: poi.id,
      title: poi.name,
      subtitle: detailLine([poi.address || poi.category], meters),
      distanceMeters: meters,
      latitude: coord?.latitude,
      longitude: coord?.longitude,
    };
  });

  const dishes: Hit[] = data.dishes.map((dish) => {
    const poi = poiById.get(dish.poiId);
    const poiCoord = pointToLatLng(poi?.location);
    const community = dish.communityId
      ? communityById.get(dish.communityId)
      : undefined;
    const meters = metersAway(
      origin,
      poiCoord?.latitude ?? community?.latitude,
      poiCoord?.longitude ?? community?.longitude,
      poi?.distanceMeters ?? community?.distanceMeters,
    );
    return {
      key: `d-${dish.id}`,
      kind: "dish",
      id: dish.id,
      restaurantId: dish.poiId,
      title: dish.name,
      subtitle: detailLine([dish.poiName], meters),
      distanceMeters: meters,
      latitude: poiCoord?.latitude ?? community?.latitude ?? undefined,
      longitude: poiCoord?.longitude ?? community?.longitude ?? undefined,
    };
  });

  return [...communities, ...restaurants, ...dishes].sort(byDistance);
}

export function SearchScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { scrolled, onScroll, scrollEventThrottle } = useScrolledEdge();
  const [tab, setTab] = useState<TabId | null>(null);
  const [draft, setDraft] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [suggestions, setSuggestions] = useState<ApiCommunity[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const [addressHit, setAddressHit] = useState<Hit | null>(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [addressLookup, setAddressLookup] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { region } = await resolveMapRegion({ requestPermission: false });
        const here = {
          latitude: region.latitude,
          longitude: region.longitude,
        };
        if (!cancelled) setOrigin(here);
        const data = await fetchCommunities({
          near: { lat: here.latitude, lng: here.longitude },
          radiusMeters: 50_000,
        });
        if (cancelled) return;
        const ranked = data
          .map((community) => ({
            community,
            meters: metersAway(
              here,
              community.latitude,
              community.longitude,
              community.distanceMeters,
            ),
          }))
          .sort((a, b) => {
            if (a.meters == null && b.meters == null) return 0;
            if (a.meters == null) return 1;
            if (b.meters == null) return -1;
            return a.meters - b.meters;
          })
          .slice(0, 4)
          .map(({ community, meters }) => ({
            ...community,
            distanceMeters: meters ?? community.distanceMeters,
          }));
        setSuggestions(ranked);
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const q = draft.trim();
    if (q.length < 2 || selection?.type === "nearby") {
      setHits([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const handle = setTimeout(async () => {
      try {
        const data = await searchAll(q);
        if (cancelled) return;
        setHits(hitsFromSearch(data, origin));
      } catch {
        if (!cancelled) setHits([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [draft, origin, selection?.type]);

  useEffect(() => {
    const q = draft.trim();
    if (!looksLikeAddress(q) || selection?.type === "nearby") {
      setAddressHit(null);
      setAddressLookup(false);
      return;
    }

    let cancelled = false;
    setAddressLookup(true);
    const handle = setTimeout(async () => {
      const resolved = await resolveAddress(q);
      if (cancelled) return;
      setAddressLookup(false);
      if (!resolved) {
        setAddressHit(null);
        return;
      }
      const meters = metersAway(origin, resolved.latitude, resolved.longitude);
      setAddressHit({
        key: "address",
        kind: "address",
        id: "address",
        title: resolved.label,
        subtitle: formatDistance(meters) ?? "Street address",
        distanceMeters: meters,
        latitude: resolved.latitude,
        longitude: resolved.longitude,
      });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [draft, origin, selection?.type]);

  const goToMap = (params: NonNullable<MainTabParamList["Map"]>) => {
    navigation.navigate("MainTabs", { screen: "Map", params });
  };

  const openNeighborhood = (id: string, name: string) => {
    goToMap({
      focusCommunityId: id,
      placeLabel: name,
      navToken: Date.now(),
    });
  };

  const openOnMap = (hit: Hit) => {
    setError(null);
    if (hit.kind === "community") {
      openNeighborhood(hit.id, hit.title);
      return;
    }
    if (
      hit.latitude != null &&
      hit.longitude != null &&
      (hit.kind === "address" ||
        hit.kind === "restaurant" ||
        hit.kind === "dish")
    ) {
      goToMap({
        focusAt: {
          latitude: hit.latitude,
          longitude: hit.longitude,
          latitudeDelta: hit.kind === "address" ? 0.03 : 0.02,
          longitudeDelta: hit.kind === "address" ? 0.03 : 0.02,
          label: hit.title,
          token: Date.now(),
          layer: hit.kind === "address" ? "enclaves" : "restaurants",
        },
        navToken: Date.now(),
      });
      return;
    }
    goToMap({
      query: hit.title,
      showResults: true,
      searchKind: hit.kind === "address" ? undefined : hit.kind,
      placeLabel: hit.title,
      navToken: Date.now(),
    });
  };

  const commitNearby = async () => {
    setBusy(true);
    setError(null);
    try {
      const { region, granted } = await resolveMapRegion({
        requestPermission: true,
        forceGps: true,
      });
      if (!granted) {
        setError("Allow location to search around you, or type an address.");
        return;
      }
      goToMap({
        openAt: {
          latitude: region.latitude,
          longitude: region.longitude,
          latitudeDelta: region.latitudeDelta,
          longitudeDelta: region.longitudeDelta,
          token: Date.now(),
        },
        navToken: Date.now(),
      });
    } catch {
      setError("Location didn’t come through. Type an address instead.");
    } finally {
      setBusy(false);
    }
  };

  const commitAddress = (
    label: string,
    latitude: number,
    longitude: number,
  ) => {
    goToMap({
      focusAt: {
        latitude,
        longitude,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
        label,
        token: Date.now(),
        layer: tab === "restaurant" || tab === "dish" ? "restaurants" : "enclaves",
      },
      navToken: Date.now(),
    });
  };

  const lookupAddress = async (label: string): Promise<Selection | null> => {
    setBusy(true);
    setError(null);
    const hit = await resolveAddress(label);
    setBusy(false);
    if (!hit) {
      setError("Add a street and city so we can find that address.");
      return null;
    }
    const next: Selection = {
      type: "address",
      label: hit.label,
      latitude: hit.latitude,
      longitude: hit.longitude,
    };
    setSelection(next);
    setDraft(hit.label);
    return next;
  };

  const onSearch = async () => {
    if (busy) return;
    setError(null);

    if (!draft.trim() || selection?.type === "nearby") {
      await commitNearby();
      return;
    }

    if (selection?.type === "address") {
      commitAddress(selection.label, selection.latitude, selection.longitude);
      return;
    }

    if (selection?.type === "community") {
      goToMap({
        focusCommunityId: selection.id,
        placeLabel: selection.name,
        navToken: Date.now(),
      });
      return;
    }

    if (selection?.type === "restaurant") {
      navigation.replace("RestaurantDetail", { restaurantId: selection.id });
      return;
    }

    if (selection?.type === "dish" && selection.restaurantId) {
      navigation.replace("RestaurantDetail", {
        restaurantId: selection.restaurantId,
      });
      return;
    }

    const text = draft.trim();
    if (looksLikeAddress(text)) {
      setBusy(true);
      const next = await lookupAddress(text);
      setBusy(false);
      if (next?.type === "address") {
        commitAddress(next.label, next.latitude, next.longitude);
      }
      return;
    }

    goToMap({
      query: text,
      showResults: true,
      searchKind: tab ?? undefined,
      navToken: Date.now(),
    });
  };

  const onChangeDraft = (text: string) => {
    setDraft(text);
    setError(null);
    setSelection((current) => {
      if (!current) return null;
      if (text.trim() === selectionLabel(current)) return current;
      return null;
    });
  };

  const selectTab = (next: TabId) => {
    setTab((current) => (current === next ? null : next));
    setSelection((current) => {
      if (!current) return null;
      if (current.type === "nearby" || current.type === "address") return current;
      if (current.type !== next) return null;
      return current;
    });
  };

  const clearAll = () => {
    setDraft("");
    setSelection(null);
    setHits([]);
    setAddressHit(null);
    setError(null);
    setTab(null);
  };

  const queryText = draft.trim();
  const showSuggestions = queryText.length === 0 || selection?.type === "nearby";
  const catalog = tab ? hits.filter((hit) => hit.kind === tab) : hits;
  const visibleHits = takeClosest(catalog, addressHit, 8);
  const showAddressPending =
    !showSuggestions &&
    addressLookup &&
    !addressHit &&
    looksLikeAddress(queryText);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.topBar}>
          <View style={styles.tabs}>
            {TABS.map((item) => {
              const selected = tab === item.id;
              const TabIcon = item.icon;
              return (
                <Pressable
                  key={item.id}
                  style={[styles.tab, selected && styles.tabOn]}
                  onPress={() => selectTab(item.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                >
                  <TabIcon
                    size={26}
                    color={selected ? colors.ink : colors.gray}
                  />
                  <Text style={[styles.tabLabel, selected && styles.tabLabelOn]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            style={styles.closeBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Close search"
            hitSlop={8}
          >
            <IconX size={18} color={colors.ink} />
          </Pressable>
        </View>

        <ScrollEdge visible={scrolled} />
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={scrollEventThrottle}
        >
          <View style={styles.card}>
            <Text style={styles.where}>Where?</Text>
            <View style={styles.field}>
              <IconSearch size={18} color={colors.ink} />
              <TextInput
                style={styles.input}
                value={draft}
                onChangeText={onChangeDraft}
                placeholder={FIELD_PLACEHOLDER}
                placeholderTextColor={colors.grayLight}
                autoFocus
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={() => {
                  void onSearch();
                }}
                clearButtonMode="never"
              />
              {draft ? (
                <Pressable
                  onPress={() => onChangeDraft("")}
                  hitSlop={8}
                  accessibilityLabel="Clear text"
                >
                  <IconX size={18} color={colors.grayLight} />
                </Pressable>
              ) : null}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Text style={styles.sectionLabel}>
              {showSuggestions ? "Suggested destinations" : "Suggestions"}
            </Text>

            {showSuggestions ? (
              <>
                <DestinationRow
                  title="Nearby"
                  subtitle="Find what’s around you"
                  selected={selection?.type === "nearby"}
                  icon={IconNavigation}
                  tileBg="#E7F0FA"
                  tileFg="#2A3EB1"
                  onPress={() => {
                    void commitNearby();
                  }}
                />
                {suggestions.map((community) => (
                  <DestinationRow
                    key={community.id}
                    title={community.name}
                    subtitle={suggestionSubtitle(community)}
                    selected={
                      selection?.type === "community" &&
                      selection.id === community.id
                    }
                    leading={
                      <CircularFlag
                        countryCode={getCommunityCountryCode(community.id)}
                        flag={getCommunityFlag(
                          community.id,
                          community.heroEmoji ?? undefined,
                        )}
                        size={40}
                      />
                    }
                    onPress={() => openNeighborhood(community.id, community.name)}
                  />
                ))}
              </>
            ) : (
              <>
                {showAddressPending ? (
                  <DestinationRow
                    title={queryText}
                    subtitle="Finding this address…"
                    selected={false}
                    icon={IconMapPin}
                    tileBg={KIND_TONE.address.bg}
                    tileFg={KIND_TONE.address.fg}
                    busy
                    onPress={() => undefined}
                  />
                ) : null}
                {searching && visibleHits.length === 0 && !showAddressPending ? (
                  <Text style={styles.status}>Looking up places…</Text>
                ) : null}
                {!searching &&
                visibleHits.length === 0 &&
                !showAddressPending ? (
                  <Text style={styles.status}>
                    No dishes, neighborhoods, or addresses match.
                  </Text>
                ) : null}
                {visibleHits.map((hit) => (
                  <DestinationRow
                    key={hit.key}
                    title={hit.title}
                    subtitle={hit.subtitle}
                    selected={isHitSelected(selection, hit)}
                    icon={iconForKind(hit.kind)}
                    tileBg={KIND_TONE[hit.kind].bg}
                    tileFg={KIND_TONE[hit.kind].fg}
                    leading={
                      hit.kind === "community" ? (
                        <CircularFlag
                          countryCode={getCommunityCountryCode(hit.id)}
                          flag={getCommunityFlag(hit.id, hit.emoji ?? undefined)}
                          size={40}
                        />
                      ) : undefined
                    }
                    onPress={() => openOnMap(hit)}
                  />
                ))}
              </>
            )}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable onPress={clearAll} hitSlop={8} accessibilityRole="button">
            <Text style={styles.clear}>Clear all</Text>
          </Pressable>
          <Pressable
            style={[styles.searchBtn, busy && styles.searchBtnBusy]}
            onPress={() => {
              void onSearch();
            }}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Search"
          >
            {busy ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <IconSearch size={16} color={colors.white} />
                <Text style={styles.searchBtnText}>Search</Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function iconForKind(kind: SuggestionKind): Icon {
  if (kind === "community") return IconUsers;
  if (kind === "restaurant") return IconToolsKitchen2;
  if (kind === "address") return IconMapPin;
  return IconDish;
}

function isHitSelected(selection: Selection | null, hit: Hit): boolean {
  if (!selection) return false;
  if (hit.kind === "address") {
    return selection.type === "address" && selection.label === hit.title;
  }
  if (hit.kind === "community") {
    return selection.type === "community" && selection.id === hit.id;
  }
  if (hit.kind === "restaurant") {
    return selection.type === "restaurant" && selection.id === hit.id;
  }
  return (
    selection.type === "dish" &&
    selection.restaurantId === (hit.restaurantId ?? hit.id) &&
    selection.name === hit.title
  );
}

function DestinationRow({
  title,
  subtitle,
  selected,
  onPress,
  icon: RowIcon,
  tileBg,
  tileFg,
  leading,
  busy,
}: {
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
  icon?: Icon;
  tileBg?: string;
  tileFg?: string;
  leading?: ReactNode;
  busy?: boolean;
}) {
  return (
    <Pressable
      style={[styles.row, selected && styles.rowSelected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {leading ??
        (RowIcon ? (
          <View style={[styles.tile, { backgroundColor: tileBg }]}>
            {busy ? (
              <ActivityIndicator color={tileFg} />
            ) : (
              <RowIcon size={26} color={tileFg} />
            )}
          </View>
        ) : null)}
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.rowSubtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: CANVAS,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    paddingRight: 16,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 8,
  },
  tabs: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  tab: {
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    minWidth: 64,
  },
  tabOn: {
    borderBottomColor: colors.ink,
  },
  tabLabel: {
    fontFamily: typography.bodyMedium,
    fontSize: 12,
    color: colors.gray,
  },
  tabLabelOn: {
    fontFamily: typography.bodySemibold,
    color: colors.ink,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  scroll: {
    paddingTop: 12,
    paddingBottom: 24,
  },
  card: {
    marginHorizontal: 16,
    backgroundColor: colors.white,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  where: {
    fontFamily: typography.display,
    fontSize: 28,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#C8C8C8",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
  },
  input: {
    flex: 1,
    fontFamily: typography.body,
    fontSize: 16,
    color: colors.ink,
    padding: 0,
  },
  error: {
    fontFamily: typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.kola,
    marginTop: 10,
  },
  sectionLabel: {
    fontFamily: typography.bodyMedium,
    fontSize: 13,
    color: colors.gray,
    marginTop: 22,
    marginBottom: 8,
  },
  status: {
    fontFamily: typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.gray,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 16,
  },
  rowSelected: {
    backgroundColor: "#F4F4F4",
  },
  tile: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: typography.bodySemibold,
    fontSize: 16,
    color: colors.ink,
  },
  rowSubtitle: {
    fontFamily: typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.gray,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#DDDDDD",
    backgroundColor: CANVAS,
  },
  clear: {
    fontFamily: typography.bodySemibold,
    fontSize: 16,
    color: colors.ink,
    textDecorationLine: "underline",
  },
  searchBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.ink,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 22,
    minWidth: 124,
  },
  searchBtnBusy: {
    opacity: 0.7,
  },
  searchBtnText: {
    fontFamily: typography.bodySemibold,
    fontSize: 16,
    color: colors.white,
  },
});
