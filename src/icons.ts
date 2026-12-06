/**
 * App icon set — skinny Ionicons outlines (same weight as Collections bookmark).
 * Home is a custom thin geometric house (Feather silhouette, Ionicons stroke).
 */
import { Ionicons } from "@expo/vector-icons";
import { createElement, type ComponentProps, type ComponentType } from "react";
import Svg, { Path } from "react-native-svg";

export type IconProps = {
  color?: string;
  size?: string | number;
};

export type Icon = ComponentType<IconProps>;

type IonName = ComponentProps<typeof Ionicons>["name"];

function toIconSize(size?: string | number): number {
  if (typeof size === "number" && Number.isFinite(size)) return size;
  if (typeof size === "string") {
    const n = Number(size);
    if (Number.isFinite(n)) return n;
  }
  return 24;
}

function ion(name: IonName): Icon {
  return function IonIcon({ color = "#222222", size }: IconProps) {
    return createElement(Ionicons, {
      name,
      size: toIconSize(size),
      color,
    });
  };
}

/** Modern house, stroke matched to Ionicons outline weight (~1.5 @ 24). */
function IconHomeThin({ color = "currentColor", size }: IconProps) {
  const s = toIconSize(size);
  return createElement(
    Svg,
    { width: s, height: s, viewBox: "0 0 24 24", fill: "none" },
    createElement(Path, {
      d: "M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20V10.5z",
      stroke: color,
      strokeWidth: 1.5,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    }),
    createElement(Path, {
      d: "M9 21.5V12h6v9.5",
      stroke: color,
      strokeWidth: 1.5,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    }),
  );
}

export const IconBell = ion("notifications-outline");
export const IconHeart = ion("heart-outline");
export const IconHeartFilled = ion("heart");
export const IconBookmark = ion("bookmark-outline");
export const IconBookmarkFilled = ion("bookmark");

export const IconArrowLeft = ion("arrow-back-outline");
export const IconArrowRight = ion("arrow-forward-outline");
export const IconArrowsMaximize = ion("expand-outline");
export const IconAward = ion("ribbon-outline");
export const IconAwardFilled = ion("medal-outline");
export const IconBolt = ion("flash-outline");
export const IconBook2 = ion("book-outline");
export const IconBuilding = ion("business-outline");
export const IconCheck = ion("checkmark-outline");
export const IconChevronDown = ion("chevron-down-outline");
export const IconChevronRight = ion("chevron-forward-outline");
export const IconChevronUp = ion("chevron-up-outline");
export const IconClock = ion("time-outline");
export const IconCoffee = ion("cafe-outline");
export const IconDish = ion("fast-food-outline");
export const IconCompass = ion("compass-outline");
export const IconFire = ion("flame-outline");
export const IconGlobe = ion("globe-outline");
export const IconHelpCircle = ion("help-circle-outline");
export const IconHome = IconHomeThin;
export const IconImage = ion("image-outline");
export const IconList = ion("list-outline");
export const IconLocate = ion("locate-outline");
export const IconMap = ion("map-outline");
export const IconMapPin = ion("location-outline");
export const IconMinus = ion("remove-outline");
export const IconMoon = ion("moon-outline");
export const IconNavigation = ion("navigate-outline");
export const IconPlus = ion("add-outline");
export const IconSearch = ion("search-outline");
export const IconSetting = ion("settings-outline");
export const IconStar = ion("star-outline");
export const IconToolsKitchen2 = ion("restaurant-outline");
export const IconUser = ion("person-outline");
export const IconUsers = ion("people-outline");
export const IconX = ion("close-outline");
export const IconEllipsisV = ion("ellipsis-vertical");
