import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../auth/AuthContext";
import { Stamp } from "../components";
import { AuthCurlPattern } from "../components/AuthCurlPattern";
import { getCommunityCountryCode } from "../data/communityFlags";
import { isSupabaseConfigured } from "../lib/supabase";
import { toUserFacingError } from "../lib/userFacingError";
import { colors, typography } from "../theme";

type Mode = "signIn" | "signUp";

const AUTH = {
  ink: colors.ink,
  muted: colors.mutedLight,
  field: colors.background,
  surface: colors.surface,
  border: colors.border,
  accent: colors.kola,
};

/** Cultural stamp fan — pigment accents only (no decorative illustrations). */
const FAN = [
  {
    communityId: "little-guyana-queens",
    name: "Little Guyana",
    ink: colors.ochre,
    tilt: -12,
    x: -56,
    y: 18,
    z: 1,
  },
  {
    communityId: "chinatown-flushing",
    name: "Chinatown · Flushing",
    ink: colors.kola,
    tilt: 10,
    x: 56,
    y: 14,
    z: 2,
  },
  {
    communityId: "koreatown-manhattan",
    name: "Koreatown",
    ink: colors.indigo,
    tilt: -2,
    x: 0,
    y: 0,
    z: 3,
  },
] as const;

function FanStamp({
  communityId,
  name,
  ink,
  tilt,
  x,
  y,
  z,
  delayMs,
}: {
  communityId: string;
  name: string;
  ink: string;
  tilt: number;
  x: number;
  y: number;
  z: number;
  delayMs: number;
}) {
  const bob = useSharedValue(0);

  useEffect(() => {
    bob.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(
          withTiming(-5, {
            duration: 2600,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0, {
            duration: 2600,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        false,
      ),
    );
  }, [bob, delayMs]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x },
      { translateY: y + bob.value },
      { rotate: `${tilt}deg` },
      { scale: z === 3 ? 1 : 0.92 },
    ],
    zIndex: z,
  }));

  return (
    <Animated.View style={[styles.fanItem, animStyle]} pointerEvents="none">
      <Stamp
        communityId={communityId}
        name={name}
        countryCode={getCommunityCountryCode(communityId)}
        size="sm"
        earned
        tiltDeg={0}
        inkColor={ink}
      />
    </Animated.View>
  );
}

export function AuthScreen() {
  const { signIn, signUp, resendSignupEmail } = useAuth();
  const [mode, setMode] = useState<Mode>("signUp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [awaitingEmailConfirm, setAwaitingEmailConfirm] = useState(false);

  const configured = isSupabaseConfigured();
  const isSignUp = mode === "signUp";

  const openEmailApp = () => {
    const url = Platform.OS === "ios" ? "message://" : "mailto:";
    void Linking.openURL(url).catch(() => {
      setError("Couldn’t open your email app. Check it manually.");
    });
  };

  const onResendConfirm = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email to resend");
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await resendSignupEmail(trimmedEmail);
      setInfo("Confirmation email sent again.");
    } catch (e) {
      setError(toUserFacingError(e, "Couldn’t resend email"));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setError(null);
    setInfo(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter email and password");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signIn") {
        await signIn(trimmedEmail, password);
      } else {
        const result = await signUp(
          trimmedEmail,
          password,
          displayName.trim() || undefined,
        );
        if (result.needsEmailConfirmation) {
          setAwaitingEmailConfirm(true);
          setMode("signIn");
          setPassword("");
        }
      }
    } catch (e) {
      setError(toUserFacingError(e, "Authentication failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <AuthCurlPattern />
      <View style={styles.foreground} pointerEvents="box-none">
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <View style={styles.hero}>
                <View style={styles.fan}>
                  {FAN.map((stamp, i) => (
                    <FanStamp
                      key={stamp.communityId}
                      {...stamp}
                      delayMs={80 + i * 100}
                    />
                  ))}
                </View>

                <View style={styles.heroCopy}>
                  <Text style={styles.wordmarkText} accessibilityRole="header">
                    Hanchi
                  </Text>
                  <Text style={styles.tagline}>Every alley holds a story.</Text>
                </View>
              </View>

              <View style={styles.formSheet}>
                {!configured ? (
                  <Text style={styles.error}>
                    Sign-in is currently unavailable. Please try again later.
                  </Text>
                ) : awaitingEmailConfirm ? (
                  <View style={styles.form}>
                    <Text style={styles.confirmTitle}>Confirm your email</Text>
                    <Text style={styles.confirmBody}>
                      We sent a link to{" "}
                      <Text style={styles.confirmEmail}>
                        {email.trim() || "your inbox"}
                      </Text>
                      . Open it to activate your account, then come back to sign
                      in.
                    </Text>

                    {error ? <Text style={styles.error}>{error}</Text> : null}
                    {info ? <Text style={styles.info}>{info}</Text> : null}

                    <Pressable
                      onPress={openEmailApp}
                      style={({ pressed }) => [
                        styles.cta,
                        pressed && styles.ctaPressed,
                      ]}
                    >
                      <Text style={styles.ctaLabel}>Open email app</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => void onResendConfirm()}
                      disabled={busy}
                      style={styles.switch}
                    >
                      {busy ? (
                        <View style={styles.switchBusy}>
                          <ActivityIndicator color={AUTH.accent} size="small" />
                          <Text style={styles.switchText}>Sending email…</Text>
                        </View>
                      ) : (
                        <Text style={styles.switchText}>
                          Resend confirmation email
                        </Text>
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setAwaitingEmailConfirm(false);
                        setMode("signIn");
                        setError(null);
                        setInfo(null);
                      }}
                      style={styles.switch}
                    >
                      <Text style={styles.switchText}>
                        I’ve confirmed. Sign in
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.form}>
                    {isSignUp ? (
                      <TextInput
                        style={styles.input}
                        placeholder="Display name"
                        placeholderTextColor={AUTH.muted}
                        autoCapitalize="words"
                        value={displayName}
                        onChangeText={setDisplayName}
                      />
                    ) : null}
                    <TextInput
                      style={styles.input}
                      placeholder="Email"
                      placeholderTextColor={AUTH.muted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      textContentType="emailAddress"
                      autoComplete="email"
                      value={email}
                      onChangeText={setEmail}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Password"
                      placeholderTextColor={AUTH.muted}
                      secureTextEntry
                      textContentType={isSignUp ? "newPassword" : "password"}
                      autoComplete={isSignUp ? "password-new" : "password"}
                      value={password}
                      onChangeText={setPassword}
                    />

                    {error ? <Text style={styles.error}>{error}</Text> : null}
                    {info ? <Text style={styles.info}>{info}</Text> : null}

                    <Pressable
                      onPress={() => void submit()}
                      disabled={busy}
                      style={({ pressed }) => [
                        styles.cta,
                        (busy || pressed) && styles.ctaPressed,
                      ]}
                    >
                      {busy ? (
                        <View style={styles.ctaBusy}>
                          <ActivityIndicator color={colors.white} />
                          <Text style={styles.ctaLabel}>
                            {isSignUp ? "Creating account…" : "Signing in…"}
                          </Text>
                        </View>
                      ) : (
                        <Text style={styles.ctaLabel}>
                          {isSignUp ? "Create account" : "Sign in"}
                        </Text>
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setMode((m) => (m === "signUp" ? "signIn" : "signUp"));
                        setAwaitingEmailConfirm(false);
                        setError(null);
                        setInfo(null);
                      }}
                      style={styles.switch}
                    >
                      <Text style={styles.switchText}>
                        {isSignUp
                          ? "Already have an account? Sign in"
                          : "New here? Create an account"}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AUTH.field,
  },
  foreground: {
    flex: 1,
    zIndex: 1,
    elevation: 2,
  },
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingTop: 40,
    paddingBottom: 16,
    justifyContent: "space-between",
  },
  hero: {
    paddingTop: 20,
    paddingBottom: 8,
    overflow: "visible",
    backgroundColor: "transparent",
  },
  fan: {
    height: 168,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  fanItem: {
    position: "absolute",
  },
  heroCopy: {
    alignItems: "center",
    paddingHorizontal: 28,
    marginTop: 16,
    paddingTop: 6,
    zIndex: 2,
    overflow: "visible",
  },
  wordmarkText: {
    fontFamily: typography.display,
    fontSize: 40,
    letterSpacing: -0.8,
    color: AUTH.ink,
    textAlign: "center",
  },
  tagline: {
    marginTop: 4,
    maxWidth: 280,
    fontFamily: typography.bodyMedium,
    fontSize: 15,
    lineHeight: 20,
    color: AUTH.muted,
    textAlign: "center",
  },
  formSheet: {
    marginHorizontal: 20,
    marginTop: 8,
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AUTH.border,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  form: {
    gap: 12,
  },
  confirmTitle: {
    fontFamily: typography.bodySemibold,
    fontSize: 20,
    color: AUTH.ink,
    textAlign: "center",
  },
  confirmBody: {
    fontFamily: typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: AUTH.muted,
    textAlign: "center",
    marginBottom: 4,
  },
  confirmEmail: {
    fontFamily: typography.bodySemibold,
    color: AUTH.ink,
  },
  input: {
    borderWidth: 1,
    borderColor: AUTH.border,
    backgroundColor: AUTH.surface,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: typography.body,
    fontSize: 16,
    color: AUTH.ink,
  },
  cta: {
    marginTop: 4,
    backgroundColor: AUTH.ink,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  ctaPressed: {
    opacity: 0.88,
  },
  ctaBusy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  ctaLabel: {
    fontFamily: typography.bodySemibold,
    fontSize: 16,
    color: colors.white,
  },
  switch: {
    alignItems: "center",
    paddingVertical: 10,
  },
  switchBusy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  switchText: {
    fontFamily: typography.bodyMedium,
    fontSize: 14,
    color: AUTH.accent,
  },
  error: {
    fontFamily: typography.body,
    fontSize: 14,
    color: colors.heart,
  },
  info: {
    fontFamily: typography.body,
    fontSize: 14,
    color: AUTH.ink,
  },
});
