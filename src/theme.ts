/**
 * Design tokens — Illustrative Editorial Minimalism (Paper → app).
 * Interface stays quiet/white; pigments are for cultural accents only.
 */

export const colors = {
  background: "#FFFFFF",
  surface: "#F8F8F8",
  tertiary: "#F0F0F0",
  ink: "#222222",
  muted: "#666666",
  mutedLight: "#757575",
  border: "#E5E5E5",
  white: "#FFFFFF",
  primary: "#222222",
  primaryDark: "#000000",

  /** Food / neighborhood pigments (accents, not chrome). */
  kola: "#C24B2A",
  paprika: "#C24B2A",
  ochre: "#D9A12B",
  gold: "#D9A12B",
  goldText: "#222222",
  tangerine: "#ED923E",
  indigo: "#2A3EB1",
  navy: "#2A3EB1",
  ultramarine: "#2A3EB1",
  palm: "#2F6B4F",
  teal: "#2F6B4F",
  basil: "#2F6B4F",
  matcha: "#749B60",
  guava: "#E58FA4",
  ube: "#A08ACB",
  coral: "#E36B55",

  map: "#F8F8F8",
  mapWater: "#EEF2F5",
  pulse: "#2A3EB1",

  /** Semantic */
  heart: "#C24B2A",
  accent: "#C24B2A",
  blue: "#2A3EB1",

  /**
   * Legacy aliases — previously purple forest CTAs.
   * Mapped to ink so existing screens pick up editorial chrome.
   */
  forest: "#222222",
  forestDark: "#000000",

  /** Splash plate (brand asset); not part of UI chrome. */
  splash: "#7C3AED",

  gray: "#666666",
  grayLight: "#757575",
};

/** Single family, three weights — Regular / Medium / Bold. */
export const typography = {
  display: "PlusJakartaSans_700Bold",
  bodyBold: "PlusJakartaSans_700Bold",
  bodySemibold: "PlusJakartaSans_700Bold",
  bodyMedium: "PlusJakartaSans_500Medium",
  body: "PlusJakartaSans_400Regular",
  /** Meta / uppercase labels (same family; use letterSpacing). */
  mono: "PlusJakartaSans_500Medium",
  monoRegular: "PlusJakartaSans_400Regular",
};

/** Restaurant / place names in list rows. */
export const listTitle = {
  fontFamily: typography.bodySemibold,
  fontSize: 16,
  color: colors.ink,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  full: 999,
};

const PIGMENTS = [
  colors.kola,
  colors.ochre,
  colors.indigo,
  colors.palm,
  colors.tangerine,
  colors.guava,
  colors.ube,
  colors.matcha,
] as const;

/** Stable pigment pick for cultural accents (chips, badges) — not illustrations. */
export function pigmentForKey(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return PIGMENTS[Math.abs(hash) % PIGMENTS.length];
}
