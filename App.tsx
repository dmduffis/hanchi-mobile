import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  DefaultTheme,
  NavigationContainer,
  type Theme,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { AppLoadingScreen } from "./src/components/AppLoadingScreen";
import { SaveSheetHost } from "./src/components/SaveSheetHost";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { colors } from "./src/theme";

/** Auth entry matches white gallery ground. */
const AUTH_FIELD = colors.background;

const MIN_SPLASH_MS = 1100;
const SETTLE_MS = 200;

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const authNavTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: AUTH_FIELD,
    card: AUTH_FIELD,
  },
};

function AppNavigation() {
  const { ready, profileReady, session, needsOnboarding, completeOnboarding } =
    useAuth();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
  });

  const [minSplashDone, setMinSplashDone] = useState(false);
  const [navReady, setNavReady] = useState(false);
  const [settled, setSettled] = useState(false);
  const nativeHidden = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setMinSplashDone(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  const resourcesReady =
    (fontsLoaded || !!fontError) && ready && (!session || profileReady);
  const mountApp = resourcesReady;
  /** Splash covers the tree only until the app is ready — never leave it mounted. */
  const showSplash = !(mountApp && minSplashDone && settled);

  useEffect(() => {
    if (!mountApp || !navReady) {
      setSettled(false);
      return;
    }
    const t = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => clearTimeout(t);
  }, [mountApp, navReady]);

  useEffect(() => {
    if (showSplash) return;
    void SplashScreen.hideAsync().catch(() => undefined);
  }, [showSplash]);

  const hideNativeOnce = useCallback(() => {
    if (nativeHidden.current) return;
    nativeHidden.current = true;
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  const isAuthEntry = !session;

  const stackTheme = useMemo((): Theme => {
    if (isAuthEntry) return authNavTheme;
    return {
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: colors.background,
        card: colors.background,
      },
    };
  }, [isAuthEntry]);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <SaveSheetHost>
          {mountApp ? (
            <View
              style={[
                styles.app,
                {
                  backgroundColor: isAuthEntry ? AUTH_FIELD : colors.background,
                },
              ]}
            >
              <StatusBar style={showSplash ? "light" : "dark"} />
              <NavigationContainer
                theme={stackTheme}
                onReady={() => setNavReady(true)}
              >
                <RootNavigator
                  isAuthenticated={!!session}
                  needsOnboarding={needsOnboarding}
                  onOnboarded={completeOnboarding}
                  entryBackground={isAuthEntry ? AUTH_FIELD : colors.background}
                />
              </NavigationContainer>
            </View>
          ) : (
            <View style={styles.bootFill} />
          )}
        </SaveSheetHost>
      </SafeAreaProvider>

      {showSplash ? (
        <View
          pointerEvents="auto"
          onLayout={hideNativeOnce}
          style={styles.splashOverlay}
          collapsable={false}
        >
          <AppLoadingScreen />
        </View>
      ) : null}
    </GestureHandlerRootView>
  );
}

export default function App() {
  return (
    <View style={styles.boot}>
      <AuthProvider>
        <AppNavigation />
      </AuthProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  boot: {
    flex: 1,
    backgroundColor: colors.splash,
  },
  bootFill: {
    flex: 1,
    backgroundColor: colors.splash,
  },
  app: {
    flex: 1,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    elevation: 100,
    backgroundColor: colors.splash,
  },
});
