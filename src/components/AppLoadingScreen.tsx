import { StatusBar } from "expo-status-bar";
import { Image, StyleSheet, View } from "react-native";

/** Native splash match: designed H mark on black. */
export function AppLoadingScreen() {
  return (
    <View style={styles.root} accessibilityLabel="Loading Hanchi">
      <StatusBar style="light" />
      <Image
        source={require("../../assets/images/splash-icon.png")}
        style={styles.mark}
        resizeMode="contain"
        accessibilityLabel="Hanchi"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  mark: {
    width: 220,
    height: 280,
  },
});
