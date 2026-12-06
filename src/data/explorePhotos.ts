/**
 * Editorial food covers (Unsplash License) for communities and dishes
 * that do not have a photo of their own.
 * Ids were checked so the crop is the dish, not a random landmark.
 */
function unsplash(photoId: string, frame: "card" | "wide"): string {
  const size = frame === "card" ? "w=900&h=1200" : "w=1600&h=1000";
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&${size}&q=80`;
}

const FOOD: Record<string, string> = {
  korean: "photo-1498654896293-37aacf113fd9",
  chinese: "photo-1496116218417-1a781b1c416c",
  taiwanese: "photo-1496116218417-1a781b1c416c",
  japanese: "photo-1557872943-16a5ac26437e",
  vietnamese: "photo-1582878826629-29b7ad1cdc43",
  thai: "photo-1559314809-0d155014e29e",
  indian: "photo-1585937421612-70a008356fbe",
  pakistani: "photo-1585937421612-70a008356fbe",
  bangladeshi: "photo-1585937421612-70a008356fbe",
  nepali: "photo-1585937421612-70a008356fbe",
  ethiopian: "photo-1604329760661-e71dc83f8f26",
  nigerian: "photo-1604329760661-e71dc83f8f26",
  ghanaian: "photo-1604329760661-e71dc83f8f26",
  senegalese: "photo-1604329760661-e71dc83f8f26",
  liberian: "photo-1604329760661-e71dc83f8f26",
  mexican: "photo-1565299585323-38d6b0865b47",
  colombian: "photo-1565299585323-38d6b0865b47",
  venezuelan: "photo-1565299585323-38d6b0865b47",
  salvadoran: "photo-1565299585323-38d6b0865b47",
  lebanese: "photo-1593001872095-7d5b3868fb1d",
  syrian: "photo-1593001872095-7d5b3868fb1d",
  palestinian: "photo-1593001872095-7d5b3868fb1d",
  yemeni: "photo-1593001872095-7d5b3868fb1d",
  egyptian: "photo-1593001872095-7d5b3868fb1d",
  jordanian: "photo-1593001872095-7d5b3868fb1d",
  greek: "photo-1529006557810-274b9b2fc783",
  italian: "photo-1513104890138-7c749659a591",
  spanish: "photo-1534080564583-6be75777b70a",
  jamaican: "photo-1504674900247-0877df9cc836",
  polish: "photo-1496116218417-1a781b1c416c",
  ukrainian: "photo-1496116218417-1a781b1c416c",
  russian: "photo-1496116218417-1a781b1c416c",
};

const DEFAULT_FOOD = "photo-1498654896293-37aacf113fd9";

function photoFor(cultureId: string | undefined): string {
  return (cultureId && FOOD[cultureId]) || DEFAULT_FOOD;
}

/** Square-ish cover for a neighborhood card. */
export function neighborhoodCover(cultureId: string | undefined): string {
  return unsplash(photoFor(cultureId), "card");
}

/** Wide cover for the featured dish. */
export function dishCover(cultureId: string | undefined): string {
  return unsplash(photoFor(cultureId), "wide");
}
