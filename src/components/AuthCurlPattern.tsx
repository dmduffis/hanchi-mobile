import { LinearGradient } from "expo-linear-gradient";
import { Image, StyleSheet, View } from "react-native";

/**
 * Soft print texture under auth — stays near-invisible so the white
 * gallery ground and pigment stamps remain the focus.
 */
export function AuthCurlPattern() {
  return (
    <View
      pointerEvents="none"
      style={styles.wrap}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image
        source={require("../../assets/images/auth-curl-bg.png")}
        style={styles.image}
        resizeMode="cover"
      />
      <LinearGradient
        colors={[
          "rgba(255, 255, 255, 0.72)",
          "rgba(255, 255, 255, 0.88)",
          "rgba(255, 255, 255, 0.96)",
          "#FFFFFF",
        ]}
        locations={[0, 0.35, 0.62, 0.88]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 0,
    elevation: 0,
  },
  image: {
    width: "100%",
    height: "100%",
    opacity: 0.12,
  },
});
