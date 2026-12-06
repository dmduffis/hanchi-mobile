import type { NavigatorScreenParams } from "@react-navigation/native";

import type { CommunityProfileTab } from "../types";

export type MainTabParamList = {
  Home: undefined;
  Moments: undefined;
  Map:
    | {
        focusCommunityId?: string;
        query?: string;
        showResults?: boolean;
        focusSearch?: boolean;
        /** Open restaurants layer scoped to a community (sheet/profile expand). */
        expandRestaurants?: {
          communityId: string;
          communityName: string;
          latitude: number;
          longitude: number;
          restaurantCoords?: { latitude: number; longitude: number }[];
        };
        /** Home “Open map” — sync camera to the Home peek and clear stale focus. */
        openAt?: {
          latitude: number;
          longitude: number;
          latitudeDelta: number;
          longitudeDelta: number;
          /** Unique per tap so the same region can re-apply. */
          token: number;
        };
        /**
         * Address search — center the camera on a geocoded point.
         * Does not text-filter communities the way `query` does.
         */
        focusAt?: {
          latitude: number;
          longitude: number;
          latitudeDelta: number;
          longitudeDelta: number;
          label: string;
          token: number;
          layer?: "enclaves" | "restaurants";
        };
        /** Label shown in the map search pill after a place is chosen. */
        placeLabel?: string;
        /** Which result type the search composer was on. */
        searchKind?: "community" | "restaurant" | "dish";
        /** Unique per search so the same query can be run again. */
        navToken?: number;
      }
    | undefined;
  Collections: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  CommunityProfile: { communityId: string; initialTab?: CommunityProfileTab };
  RestaurantDetail: { restaurantId: string };
  Search: undefined;
  Discover: undefined;
  DropIn: undefined;
  Notifications: undefined;
  StampCollection: undefined;
  BadgeCollection: undefined;
  CollectionDetail: { collectionId?: string; shareSlug?: string };
};
