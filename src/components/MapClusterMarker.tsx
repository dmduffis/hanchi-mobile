import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Marker } from "react-native-maps";

import { colors, typography } from "../theme";

type MapClusterMarkerProps = {
  cluster: { id: string; latitude: number; longitude: number; count: number };
  /** Changing this refreshes the marker bitmap (e.g. when filters change). */
  refreshToken?: string;
  onPress?: () => void;
};

/** Count bubble shown where several map pins would overlap. */
export function MapClusterMarker({
  cluster,
  refreshToken = "",
  onPress,
}: MapClusterMarkerProps) {
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  const size = cluster.count >= 40 ? 44 : cluster.count >= 15 ? 38 : 32;

  useEffect(() => {
    setTracksViewChanges(true);
    const id = setTimeout(() => setTracksViewChanges(false), 700);
    return () => clearTimeout(id);
  }, [cluster.count, refreshToken, size]);

  return (
    <Marker
      identifier={cluster.id}
      coordinate={{
        latitude: cluster.latitude,
        longitude: cluster.longitude,
      }}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracksViewChanges}
      onPress={(e) => {
        e.stopPropagation?.();
        onPress?.();
      }}
    >
      <View
        style={[
          styles.cluster,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
        collapsable={false}
        pointerEvents="none"
      >
        <Text style={styles.clusterText}>{cluster.count}</Text>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  cluster: {
    backgroundColor: colors.forest,
    borderWidth: 2.5,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  clusterText: {
    fontFamily: typography.bodySemibold,
    fontSize: 12,
    color: colors.white,
  },
});
