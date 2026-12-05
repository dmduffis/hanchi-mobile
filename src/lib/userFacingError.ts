const technicalPatterns = [
  /EXPO_PUBLIC_/i,
  /NEXT_PUBLIC_/i,
  /SUPABASE/i,
  /RAILWAY/i,
  /node_modules/i,
  /Cannot find module/i,
  /Network request failed/i,
  /fetch failed/i,
  /Request failed \(\d+\)/i,
  /localhost/i,
  /127\.0\.0\.1/,
  /\/Users\//,
  /https?:\/\//i,
];

export function toUserFacingError(
  error: unknown,
  fallback: string,
): string {
  if (!(error instanceof Error)) return fallback;

  const message = error.message.trim();
  if (!message || message.length > 160 || message.includes("\n")) {
    return fallback;
  }

  if (technicalPatterns.some((pattern) => pattern.test(message))) {
    return fallback;
  }

  return message;
}
